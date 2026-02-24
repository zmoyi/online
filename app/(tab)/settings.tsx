import { View, ScrollView, Pressable } from 'react-native';
import { useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight, Bot, Sliders, User, Download, Upload, RotateCcw, Moon, Sun, Smartphone, History, FileText } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { setThemeMode, type ThemeMode } from '@/lib/theme';
import { loadConfig } from '@/services/ai';
import { readSelfReflections } from '@/services/self-improvement';

const CURRENT_MODEL = 'DeepSeek-V3';

const SETTINGS_ITEMS = [
  { id: 'config', icon: Sliders, title: 'AI模型配置', subtitle: '调整模型参数和设置', route: true },
  { id: 'personality', icon: User, title: 'AI Core', subtitle: '查看和编辑AI的核心文件', route: true },
];

const PERSONALITY_ITEMS = [
  { id: 'daily-logs', icon: FileText, title: '每日日志', subtitle: '查看每日对话记录', route: true },
  { id: 'reflection-history', icon: History, title: '反省历史', subtitle: '查看历史反省记录', action: true },
  { id: 'import', icon: Download, title: '人格记忆文件导入', subtitle: '从文件加载人格配置', route: true },
  { id: 'export', icon: Upload, title: '人格记忆文件导出', subtitle: '保存当前人格配置到文件', route: true },
  { id: 'reset', icon: RotateCcw, title: '重置人格', subtitle: '恢复默认人格设置', route: true, danger: true },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: '跟随系统', icon: Smartphone },
  { value: 'light', label: '浅色模式', icon: Sun },
  { value: 'dark', label: '深色模式', icon: Moon },
];

const SCREEN_OPTIONS = {
  headerShown: false,
};

function ThemeSelector() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const themeMode = colorScheme === undefined ? 'system' : (colorScheme || 'light');

  // Theme-aware colors
  const isDark = colorScheme === 'dark';
  const containerBg = isDark ? 'hsl(240 5% 15%)' : 'hsl(240 5% 96%)';
  const selectedBg = 'hsl(25 85% 55%)'; // orange-600
  const unselectedColor = isDark ? 'hsl(240 5% 55%)' : 'hsl(240 5% 45%)';
  const selectedColor = '#fff';

  const handleThemeChange = async (value: ThemeMode) => {
    setColorScheme(value);
    // 同时保存到持久化存储
    await setThemeMode(value);
  };

  return (
    <View className="flex-row gap-2 p-1.5 rounded-2xl" style={{ backgroundColor: containerBg }}>
      {THEME_OPTIONS.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => handleThemeChange(option.value)}
          accessibilityLabel={option.label}
          accessibilityRole="button"
          accessibilityState={{ selected: themeMode === option.value }}
          className={`flex-1 py-2.5 px-2 rounded-xl items-center justify-center min-h-[44px] ${
            themeMode === option.value ? '' : 'bg-transparent'
          }`}
          style={{
            backgroundColor: themeMode === option.value ? selectedBg : 'transparent',
          }}>
          <Icon
            as={option.icon}
            size={18}
            color={themeMode === option.value ? selectedColor : unselectedColor}
          />
          <Text
            className="text-[11px] mt-1 font-medium"
            style={{
              color: themeMode === option.value ? selectedColor : unselectedColor,
            }}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Screen() {
  const router = useRouter();
  const [resetDialogVisible, setResetDialogVisible] = useState(false);
  const [resetResult, setResetResult] = useState<{ visible: boolean; success: boolean }>({ visible: false, success: false });

  const handleResetPersonality = async () => {
    const { resetPersonality } = await import('@/services/personality-manager');
    const result = await resetPersonality();
    setResetDialogVisible(false);
    setResetResult({ visible: true, success: result.success });
  };
  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar title="设置" />

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Appearance Section */}
          <View className="px-4 pt-4 pb-2">
            <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 ml-1">外观</Text>
            <View className="bg-card rounded-2xl border border-border/50 overflow-hidden shadow-sm">
              <View className="flex-row items-center gap-4 p-4">
                <View className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-orange-500/20 items-center justify-center">
                  <Icon as={Smartphone} className="text-primary" size={22} />
                </View>
                <View className="flex-1">
                  <Text className="text-base text-foreground font-medium">主题模式</Text>
                  <Text className="text-sm text-muted-foreground">选择应用的外观风格</Text>
                </View>
              </View>
              <View className="px-4 pb-4">
                <ThemeSelector />
              </View>
            </View>
          </View>

          {/* AI Configuration Section */}
          <View className="px-4 py-4">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">AI 配置</Text>
            <View className="bg-card rounded-lg border border-border overflow-hidden">
              {/* Current AI Model - Display Only */}
              <View className="flex-row items-center gap-4 p-4">
                <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center">
                  <Icon as={Bot} className="text-primary" size={20} />
                </View>
                <View className="flex-1">
                  <Text className="text-base text-foreground">当前使用的AI模型</Text>
                  <Text className="text-sm text-primary font-medium">{CURRENT_MODEL}</Text>
                </View>
              </View>

              {/* Divider */}
              <View className="h-px bg-border" />

              {/* Other Settings - Clickable */}
              {SETTINGS_ITEMS.map((item, index) => (
                <Pressable
                  key={item.id}
                  accessibilityLabel={item.title}
                  accessibilityHint={item.subtitle}
                  accessibilityRole="button"
                  className={`flex-row items-center gap-4 p-4 active:bg-accent min-h-[44px] ${
                    index < SETTINGS_ITEMS.length - 1 ? 'border-b border-border' : ''
                  }`}
                  onPress={() => {
                    if (item.id === 'config') {
                      router.push('/(stack)/ai-settings');
                    } else if (item.id === 'personality') {
                      router.push('/(stack)/ai-core/list');
                    }
                  }}>
                  <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center">
                    <Icon as={item.icon} className="text-primary" size={20} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-base text-foreground">{item.title}</Text>
                    <Text className="text-sm text-muted-foreground">{item.subtitle}</Text>
                  </View>
                  <Icon as={ChevronRight} className="text-muted-foreground" size={20} />
                </Pressable>
              ))}
            </View>
          </View>

          {/* Personality Management Section */}
          <View className="px-4 py-4">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">人格管理</Text>
            <View className="bg-card rounded-lg border border-border overflow-hidden">
              {PERSONALITY_ITEMS.map((item, index) => (
                <Pressable
                  key={item.id}
                  accessibilityLabel={item.title}
                  accessibilityHint={item.subtitle}
                  accessibilityRole="button"
                  className={`flex-row items-center gap-4 p-4 active:bg-accent min-h-[44px] ${
                    index < PERSONALITY_ITEMS.length - 1 ? 'border-b border-border' : ''
                  }`}
                  onPress={async () => {
                    if (item.id === 'daily-logs') {
                      router.push('/(tab)/daily-logs');
                    } else if (item.id === 'reflection-history') {
                      // 跳转到反省历史页面
                      router.push('/(stack)/reflection-history');
                    } else if (item.id === 'import') {
                      router.push('/(stack)/personality-import');
                    } else if (item.id === 'export') {
                      router.push('/(stack)/personality-export');
                    } else if (item.id === 'reset') {
                      setResetDialogVisible(true);
                    }
                  }}>
                  <View className={`w-10 h-10 rounded-full items-center justify-center ${
                    item.danger ? 'bg-destructive/10' : 'bg-primary/10'
                  }`}>
                    <Icon
                      as={item.icon}
                      className={item.danger ? 'text-destructive' : 'text-primary'}
                      size={20}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className={`text-base ${item.danger ? 'text-destructive' : 'text-foreground'}`}>
                      {item.title}
                    </Text>
                    <Text className="text-sm text-muted-foreground">{item.subtitle}</Text>
                  </View>
                  <Icon as={ChevronRight} className="text-muted-foreground" size={20} />
                </Pressable>
              ))}
            </View>
          </View>

          {/* App Info */}
          <View className="px-4 py-4">
            <Text className="text-sm font-semibold text-muted-foreground mb-3">关于</Text>
            <View className="bg-card rounded-lg border border-border p-4">
              <Text className="text-base text-foreground">online</Text>
              <Text className="text-sm text-muted-foreground">版本 1.0.0</Text>
            </View>
          </View>
        </ScrollView>

        {/* 重置人格确认弹窗 */}
        <AlertDialog open={resetDialogVisible} onOpenChange={setResetDialogVisible}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>重置人格</AlertDialogTitle>
              <AlertDialogDescription>
                确定要重置人格吗？这将恢复默认人格设置。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onPress={() => setResetDialogVisible(false)}>
                取消
              </AlertDialogCancel>
              <AlertDialogAction
                onPress={handleResetPersonality}
                className="bg-destructive hover:bg-destructive/90">
                重置
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 重置结果提示弹窗 */}
        <AlertDialog open={resetResult.visible} onOpenChange={(visible) => setResetResult({ ...resetResult, visible })}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{resetResult.success ? '重置成功' : '重置失败'}</AlertDialogTitle>
              <AlertDialogDescription>
                {resetResult.success ? '人格已恢复为默认设置' : '无法重置人格'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onPress={() => setResetResult({ visible: false, success: false })}>
                确定
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </View>
    </>
  );
}
