import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = '@app_theme_mode';

export const THEME = {
  light: {
    background: 'hsl(30 30% 98%)',
    foreground: 'hsl(30 20% 15%)',
    card: 'hsl(30 30% 100%)',
    cardForeground: 'hsl(30 20% 15%)',
    popover: 'hsl(30 30% 100%)',
    popoverForeground: 'hsl(30 20% 15%)',
    primary: 'hsl(25 85% 55%)',
    primaryForeground: 'hsl(30 30% 100%)',
    secondary: 'hsl(30 20% 95%)',
    secondaryForeground: 'hsl(30 20% 15%)',
    muted: 'hsl(30 15% 94%)',
    mutedForeground: 'hsl(30 10% 45%)',
    accent: 'hsl(35 80% 90%)',
    accentForeground: 'hsl(25 70% 45%)',
    destructive: 'hsl(0 70% 60%)',
    border: 'hsl(30 15% 88%)',
    input: 'hsl(30 15% 88%)',
    ring: 'hsl(25 85% 55%)',
    radius: '1rem',
    // 温暖的颜色用于图表
    chart1: 'hsl(15 85% 60%)',
    chart2: 'hsl(170 60% 45%)',
    chart3: 'hsl(45 85% 55%)',
    chart4: 'hsl(280 50% 55%)',
    chart5: 'hsl(340 70% 55%)',
  },
  dark: {
    background: 'hsl(30 15% 8%)',
    foreground: 'hsl(30 20% 95%)',
    card: 'hsl(30 15% 12%)',
    cardForeground: 'hsl(30 20% 95%)',
    popover: 'hsl(30 15% 12%)',
    popoverForeground: 'hsl(30 20% 95%)',
    primary: 'hsl(25 90% 65%)',
    primaryForeground: 'hsl(30 15% 10%)',
    secondary: 'hsl(30 10% 18%)',
    secondaryForeground: 'hsl(30 20% 95%)',
    muted: 'hsl(30 10% 18%)',
    mutedForeground: 'hsl(30 10% 60%)',
    accent: 'hsl(25 40% 25%)',
    accentForeground: 'hsl(25 90% 70%)',
    destructive: 'hsl(0 70% 60%)',
    border: 'hsl(30 10% 22%)',
    input: 'hsl(30 10% 22%)',
    ring: 'hsl(25 90% 65%)',
    radius: '1rem',
    // 暗色主题的图表颜色
    chart1: 'hsl(15 80% 65%)',
    chart2: 'hsl(170 55% 50%)',
    chart3: 'hsl(45 80% 60%)',
    chart4: 'hsl(280 45% 60%)',
    chart5: 'hsl(340 65% 60%)',
  },
};
 
export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};

// Theme persistence functions
export async function getThemeMode(): Promise<ThemeMode> {
  try {
    const value = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value;
    }
    return 'system';
  } catch (error) {
    console.error('Failed to get theme mode:', error);
    return 'system';
  }
}

export async function setThemeMode(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch (error) {
    console.error('Failed to set theme mode:', error);
  }
}

// Get the actual color scheme based on mode and system preference
export function getResolvedColorScheme(
  mode: ThemeMode,
  systemColorScheme: 'light' | 'dark' | null | undefined
): 'light' | 'dark' {
  if (mode === 'system') {
    return systemColorScheme ?? 'light';
  }
  return mode;
}