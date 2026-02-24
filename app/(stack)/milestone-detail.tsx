import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Trash2 } from 'lucide-react-native';
import {
  getMilestoneById,
  deleteMilestone,
  formatDateChinese,
} from '@/services/milestone-storage';
import type { Milestone } from '@/services/milestone';

export default function MilestoneDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadMilestone = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    const data = await getMilestoneById(id);
    setMilestone(data);
    setIsLoading(false);
  }, [id]);

  useEffect(() => {
    loadMilestone();
  }, [loadMilestone]);

  const handleDelete = async () => {
    if (!id) return;

    const success = await deleteMilestone(id);
    if (success) {
      router.back();
    }
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 bg-background items-center justify-center">
          <Text className="text-muted-foreground">加载中...</Text>
        </View>
      </>
    );
  }

  if (!milestone) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 bg-background items-center justify-center">
          <Text className="text-muted-foreground">里程碑不存在</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title="里程碑详情"
          showBack
          onBack={() => router.back()}
          rightElement={
            <Pressable onPress={handleDelete} className="p-2">
              <Icon as={Trash2} className="text-destructive" size={20} />
            </Pressable>
          }
        />

        <ScrollView className="flex-1">
          {/* Header */}
          <View className="px-4 py-6 items-center border-b border-border">
            <Text className="text-6xl mb-4">{milestone.emoji}</Text>
            <Text className="text-2xl font-bold text-foreground text-center">
              {milestone.title}
            </Text>
            <Text className="text-sm text-muted-foreground mt-2">
              {formatDateChinese(milestone.date)}
            </Text>
          </View>

          {/* Description */}
          <View className="p-4">
            <View className="bg-card border border-border rounded-xl p-4">
              <Text className="text-base text-foreground whitespace-pre-wrap">
                {milestone.description || '暂无描述'}
              </Text>
            </View>
          </View>

          {/* Meta info */}
          <View className="px-4 pb-8">
            <View className="bg-muted/30 rounded-lg p-3">
              <Text className="text-xs text-muted-foreground">
                创建时间: {new Date(milestone.createdAt).toLocaleString('zh-CN')}
              </Text>
              <Text className="text-xs text-muted-foreground mt-1">
                ID: {milestone.id}
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </>
  );
}
