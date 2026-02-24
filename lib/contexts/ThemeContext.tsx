import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getThemeMode, setThemeMode as saveThemeMode, getResolvedColorScheme, type ThemeMode } from '@/lib/theme';

interface ThemeContextType {
  themeMode: ThemeMode;
  colorScheme: 'light' | 'dark';
  resolvedColorScheme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [mounted, setMounted] = useState(false);
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>('light');

  // Load saved theme on mount
  useEffect(() => {
    async function loadTheme() {
      const savedMode = await getThemeMode();
      setThemeModeState(savedMode);

      // Apply saved theme immediately
      if (savedMode !== 'system') {
        setColorScheme(savedMode as 'light' | 'dark');
      } else {
        setColorScheme(systemColorScheme === 'dark' ? 'dark' : 'light');
      }
      setMounted(true);
    }
    loadTheme();
  }, [systemColorScheme]);

  // Resolve the actual color scheme based on mode
  const resolvedColorScheme = getResolvedColorScheme(themeMode, colorScheme);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    if (mode === 'system') {
      setColorScheme(systemColorScheme === 'dark' ? 'dark' : 'light');
    } else {
      setColorScheme(mode);
    }
    await saveThemeMode(mode);
  }, [systemColorScheme]);

  if (!mounted) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        colorScheme,
        resolvedColorScheme,
        setThemeMode,
        isLoading: false,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
