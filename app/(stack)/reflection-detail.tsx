import { View, ScrollView } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { useMemo } from 'react';

interface ReflectionItem {
  id: string;
  date: string;
  summary: string;
  achievements: string[];
  problems: string[];
  improvements: string[];
}

export default function ReflectionDetailScreen() {
  const router = useRouter();
  const { data } = useLocalSearchParams<{ data: string }>();

  const item: ReflectionItem | null = useMemo(() => {
    if (!data) return null;
    try {
      return JSON.parse(decodeURIComponent(data));
    } catch {
      return null;
    }
  }, [data]);

  if (!item) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 bg-background items-center justify-center">
          <Text className="text-muted-foreground">数据加载失败</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title={`反省详情 - ${item.date}`}
          showBack
          onBack={() => router.back()}
        />

        <ScrollView className="flex-1 px-4 py-4">
          {/* 摘要 */}
          <View className="bg-card rounded-lg border border-border p-4 mb-4">
            <Text className="text-sm font-semibold text-muted-foreground mb-2">反省摘要</Text>
            <Text className="text-base text-foreground">{item.summary}</Text>
          </View>

          {/* 成就 */}
          {item.achievements.length > 0 && (
            <View className="bg-card rounded-lg border border-border p-4 mb-4">
              <Text className="text-sm font-semibold text-green-600 mb-2">
                成就/进步 ({item.achievements.length})
              </Text>
              {item.achievements.map((a, i) => (
                <View key={i} className="flex-row gap-2 mb-2">
                  <Text className="text-green-600">✓</Text>
                  <Text className="text-base text-foreground flex-1">{a}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 问题 */}
          {item.problems.length > 0 && (
            <View className="bg-card rounded-lg border border-border p-4 mb-4">
              <Text className="text-sm font-semibold text-orange-600 mb-2">
                发现的问题 ({item.problems.length})
              </Text>
              {item.problems.map((p, i) => (
                <View key={i} className="flex-row gap-2 mb-2">
                  <Text className="text-orange-600">⚠</Text>
                  <Text className="text-base text-foreground flex-1">{p}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 改进计划 */}
          {item.improvements.length > 0 && (
            <View className="bg-card rounded-lg border border-border p-4 mb-4">
              <Text className="text-sm font-semibold text-blue-600 mb-2">
                改进计划 ({item.improvements.length})
              </Text>
              {item.improvements.map((i, idx) => (
                <View key={idx} className="flex-row gap-2 mb-2">
                  <Text className="text-blue-600">→</Text>
                  <Text className="text-base text-foreground flex-1">{i}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}
