import { View, ScrollView, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Download, CheckCircle, XCircle, Loader2, AlertTriangle } from 'lucide-react-native';
import { useState } from 'react';
import { importPersonality, parseImportedData, type ExportedPersonality } from '@/services/personality-manager';

const SCREEN_OPTIONS = {
  headerShown: false,
};

export default function Screen() {
  const router = useRouter();
  const [isImporting, setIsImporting] = useState(false);
  const [importedData, setImportedData] = useState<ExportedPersonality | null>(null);

  // 模拟导入（实际应该通过文件选择器）
  const handleImport = async () => {
    setIsImporting(true);

    try {
      // 这里应该使用文档选择器，但 expo 生态中没有很好的文档选择器
      // 暂时通过提示框让用户输入 JSON
      Alert.prompt(
        '导入人格配置',
        '请粘贴要导入的 JSON 数据',
        async (text) => {
          if (!text) return;

          const data = parseImportedData(text);
          if (!data) {
            Alert.alert('导入失败', '无效的 JSON 格式');
            return;
          }

          setImportedData(data);

          // 确认导入
          const result = await importPersonality(data);
          if (result.success) {
            Alert.alert(
              '导入成功',
              `已成功导入以下文件：\n${result.imported.join('\n')}`,
              [
                {
                  text: '确定',
                  onPress: () => router.back(),
                },
              ]
            );
          } else {
            Alert.alert(
              '部分导入失败',
              `成功：${result.imported.join(', ')}\n失败：${result.errors.join(', ')}`
            );
          }
        },
        'plain-text'
      );
    } catch {
      Alert.alert('导入失败', '发生错误，请重试');
    } finally {
      setIsImporting(false);
    }
  };

  // 预览导入的数据
  const renderPreview = () => {
    if (!importedData) return null;

    return (
      <View className="mt-4">
        <Text className="text-sm font-semibold text-muted-foreground mb-3">预览</Text>
        <View className="bg-card rounded-lg border border-border overflow-hidden">
          {Object.entries(importedData.files).map(([name, content], index) => (
            <View
              key={name}
              className={`flex-row items-center gap-3 p-4 ${
                index < Object.keys(importedData.files).length - 1 ? 'border-b border-border' : ''
              }`}>
              <Icon
                as={content ? CheckCircle : XCircle}
                className={content ? 'text-green-500' : 'text-muted-foreground'}
                size={20}
              />
              <View className="flex-1">
                <Text className="text-base text-foreground">{name}.md</Text>
                {content && (
                  <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                    {content.substring(0, 50)}...
                  </Text>
                )}
              </View>
              <View className={`px-2 py-1 rounded ${content ? 'bg-green-500/10' : 'bg-muted'}`}>
                <Text className={`text-xs ${content ? 'text-green-600' : 'text-muted-foreground'}`}>
                  {content ? '有内容' : '空'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar title="导入人格" showBack onBack={() => router.back()} />

        <ScrollView className="flex-1 p-4">
          {/* Header */}
          <View className="mb-6">
            <View className="flex-row items-center gap-3 mb-2">
              <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center">
                <Icon as={Download} className="text-primary" size={24} />
              </View>
              <View>
                <Text className="text-xl font-semibold text-foreground">导入人格配置</Text>
                <Text className="text-sm text-muted-foreground">从文件加载人格配置</Text>
              </View>
            </View>
          </View>

          {/* Warning */}
          <View className="mb-6 p-4 bg-amber-500/10 rounded-lg flex-row gap-3">
            <Icon as={AlertTriangle} className="text-amber-500" size={24} />
            <View className="flex-1">
              <Text className="text-sm text-amber-700 font-medium mb-1">注意事项</Text>
              <Text className="text-sm text-amber-600">
                导入将会覆盖当前的人格文件。请确保在导入前已备份您的重要数据。
              </Text>
            </View>
          </View>

          {/* Import Instructions */}
          <View className="mb-6">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">导入说明</Text>
            <View className="bg-card rounded-lg border border-border p-4">
              <Text className="text-sm text-muted-foreground mb-2">
                请粘贴之前导出的 JSON 数据到输入框中。
              </Text>
              <Text className="text-sm text-muted-foreground">
                导入的数据将覆盖现有的同名人格文件。
              </Text>
            </View>
          </View>

          {/* Import Button */}
          <Button
            onPress={handleImport}
            disabled={isImporting}
            className="w-full">
            {isImporting ? (
              <>
                <Icon as={Loader2} className="text-white mr-2 animate-spin" size={20} />
                <Text className="text-white">导入中...</Text>
              </>
            ) : (
              <>
                <Icon as={Download} className="text-white mr-2" size={20} />
                <Text className="text-white">粘贴 JSON 数据</Text>
              </>
            )}
          </Button>

          {/* Preview */}
          {renderPreview()}
        </ScrollView>
      </View>
    </>
  );
}
