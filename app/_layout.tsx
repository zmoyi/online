import 'fast-text-encoding';
import '@/global.css';

import { useColorScheme } from 'nativewind';
import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider as NavThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { getThemeMode, setThemeMode as saveThemeMode, type ThemeMode } from '@/lib/theme';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { View } from 'react-native';

const screenOptions: NativeStackNavigationOptions = {
  animation: 'slide_from_right',
  animationDuration: 300,
  gestureEnabled: true,
  gestureDirection: 'horizontal',
};

function ErrorFallback({
  error,
  retry,
}: {
  error: Error;
  retry: () => Promise<void>;
}) {
  return (
    <View className="flex-1 items-center justify-center bg-background p-4">
      <Text className="text-lg font-semibold text-foreground mb-2">出现了一些问题</Text>
      <Text className="text-sm text-muted-foreground text-center mb-4">{error.message}</Text>
      <Button onPress={retry}>
        <Text>重试</Text>
      </Button>
    </View>
  );
}

// Export ErrorBoundary for expo-router to use
export { ErrorFallback as ErrorBoundary };

function RootLayoutContent() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [resolvedColorScheme, setResolvedColorScheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  // 标记组件已挂载
  useEffect(() => {
    setMounted(true);
  }, []);

  // 加载保存的主题设置并应用
  useEffect(() => {
    if (!mounted) return;

    async function loadTheme() {
      const savedMode = await getThemeMode();
      if (savedMode !== 'system') {
        setColorScheme(savedMode);
      }
    }
    loadTheme();
  }, [setColorScheme, mounted]);

  // 监听颜色方案变化，同步到 React Navigation
  useEffect(() => {
    if (!mounted || !colorScheme) return;
    setResolvedColorScheme(colorScheme);
  }, [colorScheme, mounted]);

  return (
    <View className={resolvedColorScheme === 'dark' ? 'dark flex-1' : 'flex-1'}>
      <NavThemeProvider value={NAV_THEME[resolvedColorScheme]}>
        <StatusBar style={resolvedColorScheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={screenOptions}>
          <Stack.Screen name="(tab)" options={{ headerShown: false }} />
          <Stack.Screen name="(stack)" options={{ headerShown: false }} />
        </Stack>
        <PortalHost />
      </NavThemeProvider>
    </View>
  );
}

export default function RootLayout() {
  return <RootLayoutContent />;
}
