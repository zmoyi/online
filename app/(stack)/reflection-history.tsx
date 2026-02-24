import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { readSelfReflections, performSelfReflection } from '@/services/self-improvement';
import { loadConfig } from '@/services/ai';

interface ReflectionItem {
  id: string;
  date: string;
  summary: string;
  achievements: string[];
  problems: string[];
  improvements: string[];
  raw: string;
}

export default function ReflectionHistoryScreen() {
  const router = useRouter();
  const [reflections, setReflections] = useState<ReflectionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  // Dialog states
  const [noConfigDialogVisible, setNoConfigDialogVisible] = useState(false);
  const [reflectionCompleteDialogVisible, setReflectionCompleteDialogVisible] = useState(false);
  const [reflectionFailedDialogVisible, setReflectionFailedDialogVisible] = useState(false);
  const [failedErrorMessage, setFailedErrorMessage] = useState('');

  const loadReflections = useCallback(async () => {
    setIsLoading(true);
    const rawReflections = await readSelfReflections();

    // 解析反省记录
    const parsed = rawReflections.map((raw, index) => {
      const dateMatch = raw.match(/^## (\d{4}-\d{2}-\d{2})/);
      const date = dateMatch ? dateMatch[1] : `记录 ${index + 1}`;

      const summaryMatch = raw.match(/### 反省摘要\n([^\n]+)/);
      const summary = summaryMatch ? summaryMatch[1].trim() : '无摘要';

      const achievements: string[] = [];
      const problems: string[] = [];
      const improvements: string[] = [];

      const lines = raw.split('\n');
      let currentSection = '';

      for (const line of lines) {
        if (line.includes('### 成就')) {
          currentSection = 'achievements';
        } else if (line.includes('### 发现的问题')) {
          currentSection = 'problems';
        } else if (line.includes('### 改进计划')) {
          currentSection = 'improvements';
        } else if (line.startsWith('- ') && currentSection) {
          const content = line.replace('- ', '').trim();
          if (currentSection === 'achievements') achievements.push(content);
          else if (currentSection === 'problems') problems.push(content);
          else if (currentSection === 'improvements') improvements.push(content);
        }
      }

      return {
        id: `${date}-${index}`,
        date,
        summary,
        achievements,
        problems,
        improvements,
        raw,
      };
    }).reverse(); // 最新的在前面

    setReflections(parsed);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadReflections();
  }, [loadReflections]);

  const handlePress = (item: ReflectionItem) => {
    router.push({
      pathname: '/(stack)/reflection-detail',
      params: { id: item.id, data: encodeURIComponent(JSON.stringify(item)) },
    });
  };

  const handleGenerateReflection = async () => {
    try {
      const config = await loadConfig();
      if (!config) {
        setNoConfigDialogVisible(true);
        return;
      }

      setIsGenerating(true);
      const result = await performSelfReflection(config);

      if (result.success) {
        setReflectionCompleteDialogVisible(true);
        // 重新加载反省列表
        await loadReflections();
      } else {
        setFailedErrorMessage(result.error || '无法生成反省记录');
        setReflectionFailedDialogVisible(true);
      }
    } catch (error) {
      console.error('[Reflection] 手动反省失败:', error);
      setFailedErrorMessage('请稍后重试');
      setReflectionFailedDialogVisible(true);
    } finally {
      setIsGenerating(false);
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

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title="反省历史"
          showBack
          onBack={() => router.back()}
          rightElement={
            <Button
              size="sm"
              variant="outline"
              onPress={handleGenerateReflection}
              disabled={isGenerating}
              className="flex-row items-center gap-1"
            >
              <Icon as={Sparkles} size={14} />
              <Text className="text-xs">{isGenerating ? '生成中...' : '生成反省'}</Text>
            </Button>
          }
        />

        <ScrollView className="flex-1 px-4">
          {reflections.length === 0 ? (
            <View className="items-center justify-center py-12">
              <Text className="text-4xl mb-4">📝</Text>
              <Text className="text-base text-muted-foreground">暂无反省记录</Text>
              <Text className="text-sm text-muted-foreground mt-1">
                点击右上角按钮手动触发AI反省
              </Text>
              <Text className="text-sm text-muted-foreground">
                AI也会每20轮会话自动反省
              </Text>
            </View>
          ) : (
            <View className="py-4">
              {reflections.map((item, index) => (
                <Pressable
                  key={item.id}
                  onPress={() => handlePress(item)}
                  className="flex-row items-center gap-4 py-4 border-b border-border"
                >
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-foreground">
                      {item.date}
                    </Text>
                    <Text className="text-sm text-muted-foreground mt-1" numberOfLines={2}>
                      {item.summary}
                    </Text>
                    <View className="flex-row gap-2 mt-2">
                      {item.achievements.length > 0 && (
                        <Text className="text-xs text-green-600">✓ 成就 {item.achievements.length}</Text>
                      )}
                      {item.problems.length > 0 && (
                        <Text className="text-xs text-orange-600">⚠ 问题 {item.problems.length}</Text>
                      )}
                      {item.improvements.length > 0 && (
                        <Text className="text-xs text-blue-600">→ 改进 {item.improvements.length}</Text>
                      )}
                    </View>
                  </View>
                  <Icon as={ChevronRight} className="text-muted-foreground" size={20} />
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>

        {/* 提示配置AI弹窗 */}
        <AlertDialog open={noConfigDialogVisible} onOpenChange={setNoConfigDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>提示</AlertDialogTitle>
              <AlertDialogDescription>
                请先在设置中配置AI
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setNoConfigDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 反省完成弹窗 */}
        <AlertDialog open={reflectionCompleteDialogVisible} onOpenChange={setReflectionCompleteDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>反省完成</AlertDialogTitle>
              <AlertDialogDescription>
                AI已完成自我反省并保存
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setReflectionCompleteDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 反省失败弹窗 */}
        <AlertDialog open={reflectionFailedDialogVisible} onOpenChange={setReflectionFailedDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>反省失败</AlertDialogTitle>
              <AlertDialogDescription>
                {failedErrorMessage}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setReflectionFailedDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </View>
    </>
  );
}
