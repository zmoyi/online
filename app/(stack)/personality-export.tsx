import { View, ScrollView, Alert, Switch } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Upload, CheckCircle, XCircle, Loader2, Archive, FileText, FolderOpen } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import {
  exportPersonality,
  exportAndSharePersonality,
  getPersonalitySummary,
  exportAndSharePersonalityZip,
} from '@/services/personality-manager';

const SCREEN_OPTIONS = {
  headerShown: false,
};

export default function Screen() {
  const router = useRouter();
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [includeMemory, setIncludeMemory] = useState(true);
  const [summary, setSummary] = useState<{
    totalFiles: number;
    existingFiles: number;
    files: { name: string; exists: boolean; size?: number }[];
  } | null>(null);

  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    const data = await getPersonalitySummary();
    setSummary(data);
  };

  const handleExportJson = async () => {
    setIsExportingJson(true);

    try {
      const data = await exportPersonality();
      if (data) {
        // 尝试分享
        const shared = await exportAndSharePersonality();
        if (shared) {
          Alert.alert('导出成功', '人格配置已导出');
        }
      } else {
        Alert.alert('导出失败', '无法读取人格文件');
      }
    } catch {
      Alert.alert('导出失败', '发生错误，请重试');
    } finally {
      setIsExportingJson(false);
    }
  };

  const handleExportZip = async () => {
    setIsExportingZip(true);

    try {
      const result = await exportAndSharePersonalityZip(includeMemory);
      if (result.success) {
        Alert.alert('导出成功', '人格配置已打包成 ZIP 文件');
      } else {
        Alert.alert('导出失败', result.error || '无法创建 ZIP 文件');
      }
    } catch {
      Alert.alert('导出失败', '发生错误，请重试');
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar title="导出人格" showBack onBack={() => router.back()} />

        <ScrollView className="flex-1 p-4">
          {/* Header */}
          <View className="mb-6">
            <View className="flex-row items-center gap-3 mb-2">
              <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center">
                <Icon as={Upload} className="text-primary" size={24} />
              </View>
              <View>
                <Text className="text-xl font-semibold text-foreground">导出人格配置</Text>
                <Text className="text-sm text-muted-foreground">将当前人格保存为文件</Text>
              </View>
            </View>
          </View>

          {/* Files Summary */}
          <View className="mb-6">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">人格文件</Text>
            <View className="bg-card rounded-lg border border-border overflow-hidden">
              {summary?.files.map((file, index) => (
                <View
                  key={file.name}
                  className={`flex-row items-center gap-3 p-4 ${
                    index < (summary.files.length - 1) ? 'border-b border-border' : ''
                  }`}>
                  <Icon
                    as={file.exists ? CheckCircle : XCircle}
                    className={file.exists ? 'text-green-500' : 'text-muted-foreground'}
                    size={20}
                  />
                  <View className="flex-1">
                    <Text className="text-base text-foreground">{file.name}.md</Text>
                    {file.size !== undefined && (
                      <Text className="text-xs text-muted-foreground">
                        {file.size} 字符
                      </Text>
                    )}
                  </View>
                  <View className={`px-2 py-1 rounded ${
                    file.exists ? 'bg-green-500/10' : 'bg-muted'
                  }`}>
                    <Text className={`text-xs ${file.exists ? 'text-green-600' : 'text-muted-foreground'}`}>
                      {file.exists ? '已存在' : '空'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Export Options */}
          <View className="mb-6 p-4 bg-muted/30 rounded-lg">
            <Text className="text-sm font-semibold text-foreground mb-3">导出选项</Text>

            {/* Include Memory Option */}
            <View className="flex-row items-center justify-between py-2">
              <View className="flex-row items-center gap-2">
                <Icon as={FolderOpen} className="text-primary" size={20} />
                <View>
                  <Text className="text-base text-foreground">包含记忆文件</Text>
                  <Text className="text-xs text-muted-foreground">导出每日日志和核心记忆</Text>
                </View>
              </View>
              <Switch
                value={includeMemory}
                onValueChange={setIncludeMemory}
                className="ml-4"
              />
            </View>
          </View>

          {/* Export Methods */}
          <View className="mb-6">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">导出方式</Text>

            {/* ZIP Export Button */}
            <Button
              onPress={handleExportZip}
              disabled={isExportingZip || !summary?.existingFiles}
              className="w-full mb-3">
              {isExportingZip ? (
                <>
                  <Icon as={Loader2} className="text-white mr-2 animate-spin" size={20} />
                  <Text className="text-white">打包中...</Text>
                </>
              ) : (
                <>
                  <Icon as={Archive} className="text-white mr-2" size={20} />
                  <Text className="text-white">导出为 ZIP (推荐)</Text>
                </>
              )}
            </Button>

            {/* JSON Export Button */}
            <Button
              variant="outline"
              onPress={handleExportJson}
              disabled={isExportingJson || !summary?.existingFiles}
              className="w-full">
              {isExportingJson ? (
                <>
                  <Icon as={Loader2} className="text-primary mr-2 animate-spin" size={20} />
                  <Text className="text-primary">导出中...</Text>
                </>
              ) : (
                <>
                  <Icon as={FileText} className="text-primary mr-2" size={20} />
                  <Text className="text-primary">导出为 JSON</Text>
                </>
              )}
            </Button>
          </View>

          {/* Export Info */}
          <View className="mb-6 p-4 bg-muted/30 rounded-lg">
            <Text className="text-sm text-muted-foreground mb-2">导出说明</Text>
            <Text className="text-sm text-muted-foreground">
              ZIP 格式：将人格文件打包成 ZIP 压缩包，包含所有 Markdown 文件，可以通过系统分享功能发送给其他人。
            </Text>
            <Text className="text-sm text-muted-foreground mt-2">
              JSON 格式：将人格配置导出为 JSON 文件，便于程序化处理和导入。
            </Text>
          </View>

          {/* Empty State */}
          {!summary?.existingFiles && (
            <View className="mt-4 p-4 bg-destructive/10 rounded-lg">
              <Text className="text-sm text-destructive text-center">
                没有可导出的人格文件，请先完成人格设置
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}
