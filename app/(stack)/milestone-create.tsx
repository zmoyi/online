import { useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { addMilestone, getDefaultDate } from '@/services/milestone-storage';
import type { MilestoneType } from '@/services/milestone';
import { Heart, Trophy, Sprout, Image, MoreHorizontal } from 'lucide-react-native';

// 分类选项
const CATEGORY_OPTIONS: { key: string; label: string; icon: any; color: string; types: MilestoneType[] }[] = [
  { key: 'relation', label: '关系', icon: Heart, color: 'bg-pink-500', types: ['first', 'emotional'] },
  { key: 'achievement', label: '成就', icon: Trophy, color: 'bg-yellow-500', types: ['breakthrough', 'achievement'] },
  { key: 'growth', label: '成长', icon: Sprout, color: 'bg-green-500', types: ['growth'] },
  { key: 'memory', label: '记忆', icon: Image, color: 'bg-blue-500', types: ['memory'] },
  { key: 'other', label: '其他', icon: MoreHorizontal, color: 'bg-gray-500', types: [] },
];

// Emoji选择列表
const EMOJI_LIST = [
  '🌟', '💖', '🎉', '🏆', '🚀', '💪', '🌈', '✨',
  '🎯', '💫', '🌸', '🌺', '🎈', '🏅', '💝', '🌻',
  '🎊', '🥳', '🤝', '💕', '🌱', '📸', '🎁', '⭐',
];

export default function MilestoneCreateScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('relation');
  const [selectedEmoji, setSelectedEmoji] = useState('🌟');
  const [date, setDate] = useState(getDefaultDate());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCategoryInfo = CATEGORY_OPTIONS.find(c => c.key === selectedCategory);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('提示', '请输入里程碑标题');
      return;
    }

    if (!description.trim()) {
      Alert.alert('提示', '请输入里程碑描述');
      return;
    }

    setIsSubmitting(true);
    try {
      // 根据分类确定类型
      const categoryInfo = CATEGORY_OPTIONS.find(c => c.key === selectedCategory);
      const milestoneType = categoryInfo?.types[0] || 'achievement';

      const result = await addMilestone({
        title: title.trim(),
        description: description.trim(),
        date: date || getDefaultDate(),
        emoji: selectedEmoji,
        type: milestoneType,
      });

      if (result) {
        Alert.alert('成功', '里程碑已添加', [
          { text: '确定', onPress: () => router.back() }
        ]);
      } else {
        Alert.alert('失败', '无法保存里程碑，请重试');
      }
    } catch (err) {
      console.error('[MilestoneCreate] 保存失败:', err);
      Alert.alert('错误', '保存失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title="添加里程碑"
          showBack
          onBack={() => router.back()}
        />

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="p-4 gap-6">
            {/* Emoji选择 */}
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">选择图标</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {EMOJI_LIST.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => setSelectedEmoji(emoji)}
                    className={`w-12 h-12 rounded-xl items-center justify-center text-2xl ${
                      selectedEmoji === emoji
                        ? 'bg-primary/20 border-2 border-primary'
                        : 'bg-muted border border-border'
                    }`}
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {/* 标题输入 */}
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">标题</Text>
              <Input
                value={title}
                onChangeText={setTitle}
                placeholder="输入里程碑标题"
                maxLength={20}
              />
              <Text className="text-xs text-muted-foreground mt-1 text-right">
                {title.length}/20
              </Text>
            </View>

            {/* 描述输入 */}
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">描述</Text>
              <Textarea
                value={description}
                onChangeText={setDescription}
                placeholder="详细描述这个重要时刻..."
                maxLength={200}
                multiline
                numberOfLines={4}
                className="min-h-[100px]"
              />
              <Text className="text-xs text-muted-foreground mt-1 text-right">
                {description.length}/200
              </Text>
            </View>

            {/* 分类选择 */}
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">选择分类</Text>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((category) => {
                  const isSelected = selectedCategory === category.key;
                  return (
                    <Pressable
                      key={category.key}
                      onPress={() => setSelectedCategory(category.key)}
                      className={`flex-row items-center gap-2 px-4 py-2.5 rounded-full border ${
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'bg-muted border-border'
                      }`}
                    >
                      <Icon
                        as={category.icon}
                        size={16}
                        className={isSelected ? 'text-primary-foreground' : 'text-foreground'}
                      />
                      <Text
                        className={`text-sm ${
                          isSelected ? 'text-primary-foreground font-medium' : 'text-foreground'
                        }`}
                      >
                        {category.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 日期选择 */}
            <View>
              <Text className="text-sm font-medium text-foreground mb-2">日期</Text>
              <Input
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
              />
              <Text className="text-xs text-muted-foreground mt-1">
                格式: 2024-01-01
              </Text>
            </View>

            {/* 预览 */}
            <View className="bg-muted/30 rounded-xl p-4 border border-border">
              <Text className="text-xs text-muted-foreground mb-2">预览</Text>
              <View className="flex-row items-center gap-3">
                <Text className="text-3xl">{selectedEmoji}</Text>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">
                    {title || '标题预览'}
                  </Text>
                  <Text className="text-sm text-muted-foreground" numberOfLines={1}>
                    {description || '描述预览'}
                  </Text>
                  <View className="flex-row items-center gap-1 mt-1">
                    <Icon
                      as={selectedCategoryInfo?.icon}
                      size={12}
                      className={selectedCategoryInfo?.color.replace('bg-', 'text-')}
                    />
                    <Text className="text-xs text-muted-foreground">
                      {selectedCategoryInfo?.label} · {date}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* 提交按钮 */}
            <Button
              onPress={handleSubmit}
              disabled={isSubmitting || !title.trim() || !description.trim()}
              className="mt-2"
            >
              <Text className="text-primary-foreground font-medium">
                {isSubmitting ? '保存中...' : '保存里程碑'}
              </Text>
            </Button>
          </View>
        </ScrollView>
      </View>
    </>
  );
}
