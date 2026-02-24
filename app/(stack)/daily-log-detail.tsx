import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { readDailyLog } from '@/services/workspace';

interface LogEntry {
  time: string;
  user: string;
  ai: string;
}

export default function DailyLogDetailScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();
  const [content, setContent] = useState<string | null>(null);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadLog = useCallback(async () => {
    if (!date) return;

    setIsLoading(true);

    // 直接从日期字符串构建，避免时区问题
    // date 格式: "2025-02-18"
    const [year, month, day] = date.split('-').map(Number);
    const logDate = new Date(year, month - 1, day);

    const logContent = await readDailyLog(logDate);
    setContent(logContent);

    // 解析对话内容
    if (logContent) {
      const parsedEntries: LogEntry[] = [];
      // 先去掉开头的空行，然后按 ## 分割
      const normalizedContent = logContent.replace(/^\n+/, '');
      const blocks = normalizedContent.split(/^## /m);

      for (const block of blocks) {
        // 去掉每块开头的空白字符，确保时间戳在行首
        const trimmedBlock = block.replace(/^\s+/, '');
        if (!trimmedBlock) continue;

        const timeMatch = trimmedBlock.match(/^(\d{4}年\d{2}月\d{2}日 \d{2}:\d{2})/);
        const userMatch = trimmedBlock.match(/\*\*用户\*\*:?\s*([^\n]+)/);
        const aiMatch = trimmedBlock.match(/\*\*AI\*\*:?\s*([^\n]+)/);

        if (timeMatch) {
          parsedEntries.push({
            time: timeMatch[1],
            user: userMatch ? userMatch[1].trim() : '',
            ai: aiMatch ? aiMatch[1].trim() : '',
          });
        }
      }

      setEntries(parsedEntries.reverse());
    }

    setIsLoading(false);
  }, [date]);

  useEffect(() => {
    loadLog();
  }, [loadLog]);

  const formatDateDisplay = (dateStr: string) => {
    const match = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}年${match[2]}月${match[3]}日`;
    }
    return dateStr;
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

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title={date ? formatDateDisplay(date) : '日志详情'}
          showBack
          onBack={() => router.back()}
        />

        <ScrollView className="flex-1 px-4 py-4">
          {entries.length === 0 ? (
            <View className="items-center justify-center py-12">
              <Text className="text-4xl mb-4">📝</Text>
              <Text className="text-base text-muted-foreground">暂无对话记录</Text>
            </View>
          ) : (
            <View className="gap-4">
              {entries.map((entry, index) => (
                <View key={index} className="bg-card rounded-lg border border-border p-4">
                  <Text className="text-xs text-muted-foreground mb-2">{entry.time}</Text>

                  <View className="mb-3">
                    <Text className="text-sm font-semibold text-foreground mb-1">用户</Text>
                    <Text className="text-sm text-foreground">{entry.user || '（无）'}</Text>
                  </View>

                  <View>
                    <Text className="text-sm font-semibold text-primary mb-1">AI</Text>
                    <Text className="text-sm text-foreground">{entry.ai || '（无）'}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}
