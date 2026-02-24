import { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, TextInput } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Eye, EyeOff, Bot, Key, Palette, Check, Loader2, Globe, AlertCircle } from 'lucide-react-native';
import {
  PROVIDERS,
  PROVIDER_MODELS,
  getProviderModels,
  validateConfig,
  loadConfig,
  saveConfig,
  type ProviderType,
  type AIConfig,
  type ModelInfo,
} from '@/services/ai';

export default function AISettingsScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Dialog states
  const [apiKeyDialogVisible, setApiKeyDialogVisible] = useState(false);
  const [modelDialogVisible, setModelDialogVisible] = useState(false);
  const [saveSuccessDialogVisible, setSaveSuccessDialogVisible] = useState(false);
  const [saveErrorDialogVisible, setSaveErrorDialogVisible] = useState(false);

  // Provider state
  const [selectedProvider, setSelectedProvider] = useState<ProviderType>('siliconflow');
  const [availableModels, setAvailableModels] = useState<ModelInfo[]>(PROVIDER_MODELS['siliconflow']);
  const [selectedModel, setSelectedModel] = useState(PROVIDER_MODELS['siliconflow'][0]?.id || '');
  const [customModel, setCustomModel] = useState('');

  // API state
  const [apiEndpoint, setApiEndpoint] = useState('https://api.siliconflow.cn');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  // Validation state
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{ success: boolean; message: string } | null>(null);

  // Toggle states
  const [displayMarkdown, setDisplayMarkdown] = useState(true);
  const [streamingResponse, setStreamingResponse] = useState(true);
  const [codeHighlighting, setCodeHighlighting] = useState(true);

  // Load config on mount
  useEffect(() => {
    loadConfig()
      .then((config) => {
        // 恢复服务商选择（记住上次选择）
        const provider = config.provider || 'siliconflow';
        setSelectedProvider(provider);

        // 更新模型列表
        const models = getProviderModels(provider);
        setAvailableModels(models);

        // 如果是自定义服务商，使用保存的模型；否则使用第一个模型
        if (provider === 'custom') {
          setCustomModel(config.model);
        } else if (models.length > 0) {
          // 检查保存的模型是否在当前列表中
          const savedModelExists = models.some(m => m.id === config.model);
          setSelectedModel(savedModelExists ? config.model : models[0].id);
        }

        setApiEndpoint(config.apiEndpoint);
        setApiKey(config.apiKey || '');
        setDisplayMarkdown(config.displayMarkdown);
        setStreamingResponse(config.streaming);
        setCodeHighlighting(config.codeHighlighting);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  // 处理服务商切换
  const handleProviderChange = (provider: ProviderType) => {
    setSelectedProvider(provider);
    setValidationResult(null);

    // 获取服务商的默认端点
    const providerInfo = PROVIDERS.find(p => p.id === provider);
    if (providerInfo?.endpoint) {
      setApiEndpoint(providerInfo.endpoint);
    } else {
      setApiEndpoint('');
    }

    // 获取模型列表
    const models = getProviderModels(provider);
    setAvailableModels(models);

    // 自动选择第一个模型
    if (models.length > 0) {
      setSelectedModel(models[0].id);
      setCustomModel('');
    } else {
      // 自定义服务商，清空选择
      setSelectedModel('');
    }
  };

  // Handle save
  const handleSave = async () => {
    if (!apiKey.trim()) {
      setApiKeyDialogVisible(true);
      return;
    }

    const modelToSave = selectedProvider === 'custom' ? customModel.trim() : selectedModel;
    if (!modelToSave) {
      setModelDialogVisible(true);
      return;
    }

    setIsSaving(true);
    try {
      const config: AIConfig = {
        provider: selectedProvider,
        apiEndpoint: apiEndpoint.trim(),
        apiKey: apiKey.trim(),
        model: modelToSave,
        streaming: streamingResponse,
        displayMarkdown,
        codeHighlighting,
      };
      await saveConfig(config);
      setSaveSuccessDialogVisible(true);
    } catch (error) {
      console.error('Failed to save config:', error);
      setSaveErrorDialogVisible(true);
    } finally {
      setIsSaving(false);
    }
  };

  // 处理验证测试
  const handleValidate = async () => {
    setIsValidating(true);
    setValidationResult(null);

    try {
      const modelToValidate = selectedProvider === 'custom' ? customModel.trim() : selectedModel;
      const result = await validateConfig({
        provider: selectedProvider,
        apiEndpoint: apiEndpoint.trim(),
        apiKey: apiKey.trim(),
        model: modelToValidate,
        streaming: streamingResponse,
        displayMarkdown,
        codeHighlighting,
      });
      setValidationResult(result);
    } catch (error) {
      setValidationResult({
        success: false,
        message: error instanceof Error ? error.message : '验证失败',
      });
    } finally {
      setIsValidating(false);
    }
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 bg-background items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title="AI 设置"
          showBack
          onBack={() => router.back()}
          rightElement={
            <Button size="sm" onPress={handleSave} disabled={isSaving}>
              {isSaving ? (
                <Icon as={Loader2} className="w-4 h-4 animate-spin" />
              ) : (
                <Text className="text-sm font-medium text-primary-foreground">保存</Text>
              )}
            </Button>
          }
        />

        <ScrollView className="flex-1">
          {/* Section 1: Model Configuration */}
          <View className="px-4 py-6">
            <View className="flex-row items-center gap-2 mb-4">
              <Icon as={Bot} className="text-primary" size={16} />
              <Text className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                模型配置
              </Text>
            </View>

            <View className="gap-4">
              {/* Provider Selection */}
              <View className="gap-2">
                <Text className="text-sm font-medium">服务商</Text>
                <View className="bg-card border border-border rounded-lg overflow-hidden">
                  {PROVIDERS.map((provider) => (
                    <Pressable
                      key={provider.id}
                      className={`flex-row items-center justify-between p-4 border-b border-border last:border-b-0 ${
                        selectedProvider === provider.id ? 'bg-primary/5' : ''
                      } active:bg-accent`}
                      onPress={() => handleProviderChange(provider.id)}
                    >
                      <View>
                        <Text className="text-sm font-medium text-foreground">{provider.name}</Text>
                        <Text className="text-xs text-muted-foreground">{provider.endpoint || '自定义端点'}</Text>
                      </View>
                      {selectedProvider === provider.id && (
                        <Icon as={Check} className="text-primary" size={20} />
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Model Selection */}
              {selectedProvider === 'custom' ? (
                <View className="gap-2">
                  <Text className="text-sm font-medium">模型 ID</Text>
                  <TextInput
                    className="bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground font-mono"
                    value={customModel}
                    onChangeText={setCustomModel}
                    placeholder="输入模型 ID, 如: deepseek-ai/DeepSeek-V3"
                    placeholderTextColor="hsl(0 0% 63.9%)"
                  />
                </View>
              ) : availableModels.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-sm font-medium">模型</Text>
                  <View className="bg-card border border-border rounded-lg overflow-hidden">
                    {(() => {
                      const grouped = availableModels.reduce((acc, model) => {
                        const category = model.category || '其他';
                        if (!acc[category]) acc[category] = [];
                        acc[category].push(model);
                        return acc;
                      }, {} as Record<string, ModelInfo[]>);

                      const categories = Object.keys(grouped);
                      let globalIndex = 0;

                      return categories.map((category) => (
                        <View key={category}>
                          <View className="bg-muted/50 px-4 py-2 border-b border-border">
                            <Text className="text-xs font-semibold text-muted-foreground uppercase">
                              {category}
                            </Text>
                          </View>
                          {grouped[category].map((model) => {
                            const isLast = globalIndex === availableModels.length - 1;
                            globalIndex++;
                            const uniqueKey = `${category}-${model.id}`;
                            return (
                              <Pressable
                                key={uniqueKey}
                                className={`flex-row items-center justify-between p-4 ${
                                  !isLast ? 'border-b border-border' : ''
                                } ${selectedModel === model.id ? 'bg-primary/5' : ''} active:bg-accent`}
                                onPress={() => setSelectedModel(model.id)}
                              >
                                <View>
                                  <Text className="text-sm font-medium text-foreground">{model.name}</Text>
                                  <Text className="text-xs text-muted-foreground">{model.description}</Text>
                                </View>
                                {selectedModel === model.id && (
                                  <Icon as={Check} className="text-primary" size={20} />
                                )}
                              </Pressable>
                            );
                          })}
                        </View>
                      ));
                    })()}
                  </View>
                </View>
              ) : null}

              {/* API Endpoint */}
              <View className="gap-2">
                <Text className="text-sm font-medium">API 端点</Text>
                <TextInput
                  className="bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground font-mono"
                  value={apiEndpoint}
                  onChangeText={setApiEndpoint}
                  placeholder="https://api.siliconflow.cn"
                  placeholderTextColor="hsl(0 0% 63.9%)"
                />
              </View>

              {/* API Key */}
              <View className="gap-2">
                <Text className="text-sm font-medium">API 密钥</Text>
                <View className="relative">
                  <TextInput
                    className="bg-card border border-border rounded-lg pl-4 pr-12 py-3 text-sm text-foreground font-mono"
                    value={apiKey}
                    onChangeText={setApiKey}
                    secureTextEntry={!showApiKey}
                    placeholder="输入 API Key..."
                    placeholderTextColor="hsl(0 0% 63.9%)"
                  />
                  <Pressable
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    onPress={() => setShowApiKey(!showApiKey)}
                  >
                    <Icon
                      as={showApiKey ? EyeOff : Eye}
                      className="text-muted-foreground"
                      size={20}
                    />
                  </Pressable>
                </View>
              </View>

              {/* Test Connection Button */}
              <View className="gap-2">
                <Button
                  onPress={handleValidate}
                  disabled={!apiKey.trim() || !apiEndpoint.trim() || isValidating}
                  variant="outline"
                  className="w-full"
                >
                  <View className="flex-row items-center">
                    <Icon
                      key={isValidating ? 'loader' : 'globe'}
                      as={isValidating ? Loader2 : Globe}
                      className={`w-4 h-4 mr-2 ${isValidating ? 'animate-spin' : ''}`}
                      size={16}
                    />
                    <Text>{isValidating ? '测试中...' : '测试连接'}</Text>
                  </View>
                </Button>

                {validationResult && (
                  <View className={`flex-row items-center gap-2 p-3 rounded-lg ${
                    validationResult.success ? 'bg-green-500/10' : 'bg-red-500/10'
                  }`}>
                    <Icon
                      as={validationResult.success ? Check : AlertCircle}
                      className={validationResult.success ? 'text-green-500' : 'text-red-500'}
                      size={16}
                    />
                    <Text className={`text-sm flex-1 ${
                      validationResult.success ? 'text-green-500' : 'text-red-500'
                    }`}>
                      {validationResult.message}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Section 2: Authentication */}
          <View className="px-4 py-6">
            <View className="flex-row items-center gap-2 mb-4">
              <Icon as={Key} className="text-primary" size={16} />
              <Text className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                认证
              </Text>
            </View>

            <View className="bg-card border border-border rounded-lg p-4">
              <Text className="text-sm font-medium text-foreground">认证方式</Text>
              <Text className="text-sm text-muted-foreground mt-1">Bearer Token</Text>
            </View>
          </View>

          {/* Section 3: Appearance */}
          <View className="px-4 py-6 pb-24">
            <View className="flex-row items-center gap-2 mb-4">
              <Icon as={Palette} className="text-primary" size={16} />
              <Text className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                外观
              </Text>
            </View>

            <View className="gap-2">
              {/* Display Markdown */}
              <Pressable
                className="flex-row items-center justify-between p-4 bg-card border border-border rounded-lg"
                onPress={() => setDisplayMarkdown(!displayMarkdown)}
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center">
                    <Text className="text-primary text-xs">M</Text>
                  </View>
                  <View>
                    <Text className="text-sm font-medium text-foreground">显示 Markdown</Text>
                    <Text className="text-xs text-muted-foreground">渲染消息中的 Markdown 格式</Text>
                  </View>
                </View>
                <Switch
                  checked={displayMarkdown}
                  onCheckedChange={setDisplayMarkdown}
                />
              </Pressable>

              {/* Streaming Response */}
              <Pressable
                className="flex-row items-center justify-between p-4 bg-card border border-border rounded-lg"
                onPress={() => setStreamingResponse(!streamingResponse)}
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center">
                    <Text className="text-primary text-xs">S</Text>
                  </View>
                  <View>
                    <Text className="text-sm font-medium text-foreground">流式响应</Text>
                    <Text className="text-xs text-muted-foreground">实时显示 AI 生成的回复</Text>
                  </View>
                </View>
                <Switch
                  checked={streamingResponse}
                  onCheckedChange={setStreamingResponse}
                />
              </Pressable>

              {/* Code Highlighting */}
              <Pressable
                className="flex-row items-center justify-between p-4 bg-card border border-border rounded-lg"
                onPress={() => setCodeHighlighting(!codeHighlighting)}
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center">
                    <Text className="text-primary text-xs">&lt;/&gt;</Text>
                  </View>
                  <View>
                    <Text className="text-sm font-medium text-foreground">代码高亮</Text>
                    <Text className="text-xs text-muted-foreground">代码块使用语法高亮</Text>
                  </View>
                </View>
                <Switch
                  checked={codeHighlighting}
                  onCheckedChange={setCodeHighlighting}
                />
              </Pressable>
            </View>
          </View>
        </ScrollView>

        {/* API Key 提示弹窗 */}
        <AlertDialog open={apiKeyDialogVisible} onOpenChange={setApiKeyDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>提示</AlertDialogTitle>
              <AlertDialogDescription>
                请输入 API 密钥
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setApiKeyDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 模型选择提示弹窗 */}
        <AlertDialog open={modelDialogVisible} onOpenChange={setModelDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>提示</AlertDialogTitle>
              <AlertDialogDescription>
                请选择或输入模型
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setModelDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 保存成功弹窗 */}
        <AlertDialog open={saveSuccessDialogVisible} onOpenChange={setSaveSuccessDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>成功</AlertDialogTitle>
              <AlertDialogDescription>
                配置已保存
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => {
                setSaveSuccessDialogVisible(false);
                router.back();
              }}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 保存失败弹窗 */}
        <AlertDialog open={saveErrorDialogVisible} onOpenChange={setSaveErrorDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>错误</AlertDialogTitle>
              <AlertDialogDescription>
                保存配置失败
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setSaveErrorDialogVisible(false)}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </View>
    </>
  );
}
