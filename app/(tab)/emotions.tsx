import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable, RefreshControl } from 'react-native';
import { Stack } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { RefreshCw, Calendar, ChevronDown, Info } from 'lucide-react-native';
import { getEmotionStats, getEmotionName, getEmotionColor, getEmotionEmoji, type EmotionStats, type EmotionType } from '@/services/emotion-analysis';

const SCREEN_OPTIONS = {
  headerShown: false,
};

// 时间范围选项
const TIME_RANGE_OPTIONS = [
  { key: 7, label: '最近7天' },
  { key: 14, label: '最近14天' },
  { key: 30, label: '最近30天' },
  { key: 90, label: '最近90天' },
];

// 情绪类型排序（按积极/消极分类）
const EMOTION_CATEGORIES: { label: string; emotions: EmotionType[] }[] = [
  { label: '积极情绪', emotions: ['happy', 'excited', 'hopeful', 'grateful', 'calm'] },
  { label: '中性情绪', emotions: ['neutral', 'confused'] },
  { label: '消极情绪', emotions: ['sad', 'anxious', 'angry', 'fearful', 'lonely'] },
];

export default function EmotionsScreen() {
  const [stats, setStats] = useState<EmotionStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDays, setSelectedDays] = useState(7);
  const [showTimeRangePicker, setShowTimeRangePicker] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const emotionStats = await getEmotionStats(null, selectedDays);
      setStats(emotionStats);
    } catch (error) {
      console.error('[Emotions] 加载情绪统计失败:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDays]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await loadStats();
    setIsRefreshing(false);
  };

  const handleTimeRangeChange = (days: number) => {
    setSelectedDays(days);
    setShowTimeRangePicker(false);
    setIsLoading(true);
  };

  // 过滤出有数据的情绪
  const getActiveEmotions = () => {
    if (!stats) return [];
    return Object.entries(stats.emotionDistribution)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  };

  // 计算百分比
  const getPercentage = (count: number): string => {
    if (!stats || stats.totalMessages === 0) return '0%';
    return `${Math.round((count / stats.totalMessages) * 100)}%`;
  };

  // 获取当前选中的时间范围标签
  const getCurrentTimeRangeLabel = () => {
    return TIME_RANGE_OPTIONS.find(opt => opt.key === selectedDays)?.label || '最近7天';
  };

  // 渲染情绪趋势（简化版使用emoji列表）
  const renderTrendChart = () => {
    if (!stats || stats.trendData.length === 0) {
      return (
        <View className="bg-gradient-to-br from-card to-accent/20 rounded-2xl p-8 items-center border border-border/50">
          <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Text className="text-3xl">📊</Text>
          </View>
          <Text className="text-foreground font-medium text-center mb-1">暂无趋势数据</Text>
          <Text className="text-sm text-muted-foreground text-center">
            多聊天后会显示情绪变化趋势
          </Text>
        </View>
      );
    }

    return (
      <View className="bg-gradient-to-br from-card to-accent/20 rounded-2xl p-5 border border-border/50">
        <View className="flex-row items-center gap-2 mb-4">
          <View className="w-1.5 h-1.5 rounded-full bg-primary" />
          <Text className="text-sm font-semibold text-foreground">情绪变化趋势</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row items-end gap-3 pb-2">
            {stats.trendData.map((data, index) => (
              <View key={index} className="items-center">
                <View className="w-10 h-10 rounded-full bg-card items-center justify-center mb-2 shadow-sm">
                  <Text className="text-xl">{getEmotionEmoji(data.emotion)}</Text>
                </View>
                <View
                  className="w-10 rounded-2xl"
                  style={{
                    height: Math.max(20, data.intensity * 60),
                    backgroundColor: getEmotionColor(data.emotion),
                    opacity: 0.8,
                  }}
                />
                <Text className="text-xs text-muted-foreground mt-2 font-medium">
                  {data.date.slice(5)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  // 渲染情绪分布柱状图
  const renderDistributionChart = () => {
    const activeEmotions = getActiveEmotions();

    if (activeEmotions.length === 0) {
      return (
        <View className="bg-gradient-to-br from-card to-accent/20 rounded-2xl p-8 items-center border border-border/50">
          <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Text className="text-3xl">📈</Text>
          </View>
          <Text className="text-foreground font-medium text-center mb-1">暂无情绪数据</Text>
          <Text className="text-sm text-muted-foreground text-center">
            开始聊天后会分析你的情绪
          </Text>
        </View>
      );
    }

    // 获取最大数量用于计算比例
    const maxCount = Math.max(...activeEmotions.map(([_, count]) => count));

    return (
      <View className="bg-gradient-to-br from-card to-accent/20 rounded-2xl p-5 border border-border/50">
        <View className="flex-row items-center gap-2 mb-4">
          <View className="w-1.5 h-1.5 rounded-full bg-primary" />
          <Text className="text-sm font-semibold text-foreground">情绪分布</Text>
        </View>
        <View className="gap-4">
          {activeEmotions.slice(0, 6).map(([emotion, count]) => (
            <View key={emotion} className="flex-row items-center gap-3">
              <Text className="text-2xl w-10 text-center">{getEmotionEmoji(emotion as EmotionType)}</Text>
              <View className="flex-1">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-sm text-foreground font-medium">{getEmotionName(emotion as EmotionType)}</Text>
                  <Text className="text-sm text-muted-foreground">
                    {count} ({getPercentage(count)})
                  </Text>
                </View>
                <View className="h-2 bg-muted rounded-full overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${(count / maxCount) * 100}%`,
                      backgroundColor: getEmotionColor(emotion as EmotionType),
                    }}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  // 渲染统计卡片
  const renderStatCards = () => {
    if (!stats || stats.totalMessages === 0) {
      return null;
    }

    return (
      <View className="flex-row gap-3">
        <View className="flex-1 bg-card border border-border rounded-xl p-4">
          <Text className="text-2xl mb-1">💬</Text>
          <Text className="text-2xl font-bold text-foreground">{stats.totalMessages}</Text>
          <Text className="text-sm text-muted-foreground">分析消息数</Text>
        </View>
        <View className="flex-1 bg-card border border-border rounded-xl p-4">
          <Text className="text-2xl mb-1">{getEmotionEmoji(stats.dominantEmotion)}</Text>
          <Text className="text-lg font-bold text-foreground">{getEmotionName(stats.dominantEmotion)}</Text>
          <Text className="text-sm text-muted-foreground">主导情绪</Text>
        </View>
        <View className="flex-1 bg-card border border-border rounded-xl p-4">
          <Text className="text-2xl mb-1">📊</Text>
          <Text className="text-2xl font-bold text-foreground">
            {Math.round(stats.averageIntensity * 100)}%
          </Text>
          <Text className="text-sm text-muted-foreground">平均强度</Text>
        </View>
      </View>
    );
  };

  // 渲染分类统计
  const renderCategoryStats = () => {
    if (!stats || stats.totalMessages === 0) {
      return null;
    }

    return (
      <View className="gap-4">
        {EMOTION_CATEGORIES.map((category) => {
          const categoryCount = category.emotions.reduce(
            (sum, emotion) => sum + (stats.emotionDistribution[emotion] || 0),
            0
          );
          const percentage = getPercentage(categoryCount);

          return (
            <View key={category.label} className="bg-muted/30 rounded-xl p-4">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-sm font-medium text-foreground">{category.label}</Text>
                <Text className="text-sm text-muted-foreground">
                  {categoryCount} ({percentage})
                </Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {category.emotions.map((emotion) => {
                  const count = stats.emotionDistribution[emotion] || 0;
                  if (count === 0) return null;
                  return (
                    <View
                      key={emotion}
                      className="flex-row items-center gap-1 px-2 py-1 rounded-full"
                      style={{ backgroundColor: getEmotionColor(emotion) + '20' }}
                    >
                      <Text>{getEmotionEmoji(emotion)}</Text>
                      <Text className="text-xs text-foreground">{getEmotionName(emotion)}</Text>
                      <Text className="text-xs text-muted-foreground">{count}</Text>
                    </View>
                  );
                })}
                {categoryCount === 0 && (
                  <Text className="text-xs text-muted-foreground">暂无</Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar
          title="情绪统计"
          rightElement={
            <Pressable
              onPress={handleRefresh}
              disabled={isRefreshing}
              className="p-2"
              accessibilityLabel="刷新情绪统计"
              accessibilityRole="button"
            >
              <Icon
                as={RefreshCw}
                className={isRefreshing ? 'text-muted-foreground' : 'text-foreground'}
                size={20}
              />
            </Pressable>
          }
        />

        {/* 时间范围选择器 */}
        <View className="px-4 py-2">
          <Pressable
            onPress={() => setShowTimeRangePicker(!showTimeRangePicker)}
            className="flex-row items-center justify-between bg-muted px-4 py-2 rounded-lg"
          >
            <View className="flex-row items-center gap-2">
              <Icon as={Calendar} size={16} className="text-muted-foreground" />
              <Text className="text-sm text-foreground">{getCurrentTimeRangeLabel()}</Text>
            </View>
            <Icon
              as={ChevronDown}
              className="text-muted-foreground"
              size={16}
            />
          </Pressable>

          {showTimeRangePicker && (
            <View className="absolute top-12 left-4 right-4 bg-card border border-border rounded-lg shadow-lg z-10">
              {TIME_RANGE_OPTIONS.map((option) => (
                <Pressable
                  key={option.key}
                  onPress={() => handleTimeRangeChange(option.key)}
                  className={`px-4 py-3 border-b border-border last:border-b-0 ${
                    selectedDays === option.key ? 'bg-primary/10' : ''
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      selectedDays === option.key
                        ? 'text-primary font-medium'
                        : 'text-foreground'
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <ScrollView
          className="flex-1 px-4"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
            />
          }
        >
          {isLoading ? (
            <View className="items-center justify-center py-12">
              <Text className="text-muted-foreground">加载中...</Text>
            </View>
          ) : (
            <View className="gap-4 pb-6">
              {/* 统计卡片 */}
              {renderStatCards()}

              {/* 情绪趋势图 */}
              {renderTrendChart()}

              {/* 情绪分布图 */}
              {renderDistributionChart()}

              {/* 分类统计 */}
              {renderCategoryStats()}

              {/* 说明 */}
              <View className="bg-muted/30 rounded-xl p-4 flex-row gap-2 items-start">
                <Icon as={Info} size={16} className="text-muted-foreground mt-0.5" />
                <View className="flex-1">
                  <Text className="text-xs text-muted-foreground">
                    情绪分析基于你的聊天内容自动进行。系统会识别消息中的情绪倾向，帮助你了解自己的情绪模式。
                  </Text>
                  <Text className="text-xs text-muted-foreground mt-2">
                    所有数据仅保存在本地，不会上传至服务器。
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}
