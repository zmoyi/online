import { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { ChevronRight, RefreshCw, Plus, Heart, Trophy, Sprout, Image, MoreHorizontal } from 'lucide-react-native';
import { getAllMilestones, formatDateChinese, refreshAllMilestones } from '@/services/milestone-storage';
import type { Milestone, MilestoneType } from '@/services/milestone';
import { Button } from '@/components/ui/button';
import { loadConfig } from '@/services/ai';
import { useColorScheme } from 'nativewind';
import { THEME } from '@/lib/theme';

const SCREEN_OPTIONS = {
  headerShown: false,
};

// 里程碑类型映射
const MILESTONE_TYPE_MAP: Record<string, { label: string; icon: any; color: string }> = {
  relation: { label: '关系', icon: Heart, color: 'text-pink-500' },
  achievement: { label: '成就', icon: Trophy, color: 'text-yellow-500' },
  growth: { label: '成长', icon: Sprout, color: 'text-green-500' },
  memory: { label: '记忆', icon: Image, color: 'text-blue-500' },
  other: { label: '其他', icon: MoreHorizontal, color: 'text-gray-500' },
};

// 里程碑原始类型到分类的映射
const TYPE_TO_CATEGORY: Record<MilestoneType, string> = {
  first: 'relation',
  emotional: 'relation',
  breakthrough: 'achievement',
  achievement: 'achievement',
  growth: 'growth',
  memory: 'memory',
};

const FILTER_OPTIONS = [
  { key: 'all', label: '全部' },
  { key: 'relation', label: '关系' },
  { key: 'achievement', label: '成就' },
  { key: 'growth', label: '成长' },
  { key: 'memory', label: '记忆' },
  { key: 'other', label: '其他' },
];

function getMilestoneCategory(milestone: Milestone): string {
  if (!milestone.type) return 'other';
  return TYPE_TO_CATEGORY[milestone.type] || 'other';
}

function getCategoryInfo(categoryKey: string) {
  return MILESTONE_TYPE_MAP[categoryKey] || MILESTONE_TYPE_MAP.other;
}

export default function Screen() {
  const router = useRouter();
  const { colorScheme: resolvedTheme } = useColorScheme();
  const resolvedThemeValue = resolvedTheme || 'light';
  const theme = THEME[resolvedThemeValue];
  const isDark = resolvedThemeValue === 'dark';

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');

  // 根据筛选过滤里程碑
  const filteredMilestones = activeFilter === 'all'
    ? milestones
    : milestones.filter(m => getMilestoneCategory(m) === activeFilter);

  useEffect(() => {
    loadMilestones();
  }, []);

  const loadMilestones = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const stored = await getAllMilestones();
      // 按日期倒序
      const sortedMilestones = stored.sort((a, b) => b.date.localeCompare(a.date));
      setMilestones(sortedMilestones);
    } catch (err) {
      console.error('[Milestones] 加载里程碑失败:', err);
      setError('加载里程碑失败，请稍后重试');
      Alert.alert('加载失败', '无法加载里程碑数据，请检查网络连接后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMilestonePress = (milestone: Milestone) => {
    router.push(`/milestone-detail?id=${milestone.id}`);
  };

  const handleAddMilestone = () => {
    router.push('/(stack)/milestone-create' as any);
  };

  const handleRetry = () => {
    loadMilestones();
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      const config = await loadConfig();
      if (!config) {
        Alert.alert('提示', '请先在设置中配置AI');
        return;
      }

      const result = await refreshAllMilestones(config);

      if (result.success) {
        if (result.newMilestones.length > 0) {
          Alert.alert('刷新成功', `新增 ${result.newMilestones.length} 个里程碑`);
        } else {
          Alert.alert('刷新完成', '没有发现新的里程碑');
        }
        // 重新加载里程碑列表
        await loadMilestones();
      } else {
        Alert.alert('刷新失败', result.errors.join(', '));
      }
    } catch (err) {
      console.error('[Milestones] 刷新里程碑失败:', err);
      Alert.alert('刷新失败', '请稍后重试');
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar
          title="记忆里程碑"
          rightElement={
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={handleAddMilestone}
                className="p-2"
                accessibilityLabel="添加里程碑"
                accessibilityRole="button"
              >
                <Icon as={Plus} className="text-foreground" size={20} />
              </Pressable>
              <Pressable
                onPress={handleRefresh}
                disabled={isRefreshing}
                className="p-2"
                accessibilityLabel="刷新里程碑"
                accessibilityRole="button"
              >
                <Icon
                  as={RefreshCw}
                  className={isRefreshing ? 'text-muted-foreground' : 'text-foreground'}
                  size={20}
                />
              </Pressable>
            </View>
          }
        />

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* 筛选标签栏 */}
          {milestones.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="py-3 px-4 border-b border-border"
              contentContainerStyle={{ gap: 8 }}
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = activeFilter === option.key;
                const CategoryIcon = option.key === 'all'
                  ? null
                  : (option.key ? MILESTONE_TYPE_MAP[option.key]?.icon : null);

                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setActiveFilter(option.key)}
                    className={`px-3 py-1.5 rounded-full flex-row items-center gap-1.5 ${
                      isActive ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    {CategoryIcon && !isActive && (
                      <Icon as={CategoryIcon} size={14} className={MILESTONE_TYPE_MAP[option.key]?.color} />
                    )}
                    <Text
                      className={`text-sm ${
                        isActive ? 'text-primary-foreground font-medium' : 'text-foreground'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View className="px-4">
            {isLoading ? (
              <View className="items-center justify-center py-12">
                <Text className="text-muted-foreground">加载中...</Text>
              </View>
            ) : error ? (
              <View className="items-center justify-center py-12 gap-4">
                <Text className="text-4xl mb-4">⚠️</Text>
                <Text className="text-base text-destructive">{error}</Text>
                <Button onPress={handleRetry} variant="outline" className="mt-2">
                  <Icon as={RefreshCw} className="mr-2" size={16} />
                  <Text>重试</Text>
                </Button>
              </View>
            ) : milestones.length === 0 ? (
              <View className="items-center justify-center py-12">
                <Text className="text-4xl mb-4">📝</Text>
                <Text className="text-base text-muted-foreground">暂无里程碑</Text>
                <Text className="text-sm text-muted-foreground mt-1">
                  点击右上角 + 手动添加里程碑
                </Text>
              </View>
            ) : filteredMilestones.length === 0 ? (
              <View className="items-center justify-center py-12">
                <Text className="text-4xl mb-4">🔍</Text>
                <Text className="text-base text-muted-foreground">该分类暂无里程碑</Text>
              </View>
            ) : (
              <>
                {/* 时间线 */}
                <View className="py-4">
                  {filteredMilestones.map((milestone, index) => {
                    const category = getMilestoneCategory(milestone);
                    const categoryInfo = getCategoryInfo(category);
                    const CategoryIcon = categoryInfo.icon;
                    const isLast = index === filteredMilestones.length - 1;

                    return (
                      <Pressable
                        key={milestone.id}
                        onPress={() => handleMilestonePress(milestone)}
                        accessibilityLabel={`${milestone.emoji} ${milestone.title}`}
                        accessibilityHint={milestone.description}
                        accessibilityRole="button"
                        className="flex-row gap-3"
                      >
                        {/* 时间线 */}
                        <View className="items-center w-10">
                          {/* 顶部连线 */}
                          {index > 0 && (
                            <View className="w-0.5 h-3 bg-border" />
                          )}
                          {/* 圆点 */}
                          <View
                            className={`w-3 h-3 rounded-full border-2 ${
                              category === 'relation'
                                ? 'bg-pink-400 border-pink-500'
                                : category === 'achievement'
                                ? 'bg-yellow-400 border-yellow-500'
                                : category === 'growth'
                                ? 'bg-green-400 border-green-500'
                                : category === 'memory'
                                ? 'bg-blue-400 border-blue-500'
                                : 'bg-gray-400 border-gray-500'
                            }`}
                          />
                          {/* 底部连线 */}
                          {!isLast && (
                            <View className="w-0.5 flex-1 bg-border" />
                          )}
                        </View>

                        {/* 内容卡片 */}
                        <View className="flex-1 pb-4">
                          <View className={`border rounded-2xl p-5 shadow-sm ${
                            isDark
                              ? 'bg-gradient-to-br from-card to-accent/20 border-border/50'
                              : 'bg-white border-gray-100'
                          }`}>
                            {/* 分类标签 */}
                            <View className="flex-row items-center justify-between mb-2">
                              <View className="flex-row items-center gap-1.5">
                                <Icon as={CategoryIcon} size={12} className={categoryInfo.color} />
                                <Text className="text-xs text-muted-foreground">
                                  {categoryInfo.label}
                                </Text>
                              </View>
                              <Text className="text-xs text-muted-foreground">
                                {milestone.date.includes('年')
                                  ? milestone.date
                                  : formatDateChinese(milestone.date)}
                              </Text>
                            </View>

                            {/* 标题和emoji */}
                            <View className="flex-row items-center gap-2 mb-1">
                              <Text className="text-2xl">{milestone.emoji}</Text>
                              <Text className="text-base font-semibold text-foreground flex-1">
                                {milestone.title}
                              </Text>
                              <Icon as={ChevronRight} className="text-muted-foreground" size={16} />
                            </View>

                            {/* 描述 */}
                            <Text className="text-sm text-muted-foreground" numberOfLines={2}>
                              {milestone.description}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* 统计 */}
                <View
                  className={`rounded-2xl p-8 items-center mt-4 mb-6 border ${
                    isDark
                      ? 'bg-gradient-to-br from-primary/10 to-orange-500/10 border-primary/20'
                      : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200'
                  }`}>
                  <Text className="text-3xl mb-1">💫</Text>
                  <Text className="text-base font-semibold text-foreground">
                    共 {milestones.length} 个里程碑
                  </Text>
                  {activeFilter !== 'all' && (
                    <Text className="text-sm text-muted-foreground mt-1">
                      其中 {filteredMilestones.length} 个{getCategoryInfo(activeFilter).label}
                    </Text>
                  )}
                  <Text className="text-sm text-muted-foreground text-center mt-2">
                    我们的关系正在不断发展
                  </Text>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </>
  );
}
