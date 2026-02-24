import { memo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { ChevronLeft, MoreVertical, Sun, Moon } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

interface TopBarProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  showMore?: boolean;
  showThemeToggle?: boolean;
  rightElement?: React.ReactNode;
}

export const TopBar = memo(function TopBar({
  title,
  showBack = false,
  onBack,
  showMore = false,
  showThemeToggle = false,
  rightElement,
}: TopBarProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme, toggleColorScheme } = useColorScheme();

  return (
    <View
      className="flex-row items-center justify-between px-4 py-3 bg-background"
      style={{ paddingTop: insets.top }}>
      {/* Left section */}
      <View className="w-11 items-start">
        {showBack && (
          <Button variant="ghost" size="icon" onPress={onBack} accessibilityLabel="返回" accessibilityRole="button">
            <Icon as={ChevronLeft} size={24} />
          </Button>
        )}
      </View>

      {/* Center title */}
      <View className="flex-1 items-center">
        {title && (
          <Text className="text-lg font-bold text-foreground">{title}</Text>
        )}
      </View>

      {/* Right section */}
      <View className="min-w-11 items-end">
        <View className="flex-row items-center gap-1">
          {showThemeToggle && (
            <Button variant="ghost" size="icon" onPress={toggleColorScheme} accessibilityLabel={colorScheme === 'dark' ? '切换到浅色模式' : '切换到深色模式'} accessibilityRole="button">
              <Icon
                as={colorScheme === 'dark' ? Sun : Moon}
                size={22}
              />
            </Button>
          )}
          {showMore && (
            <Button variant="ghost" size="icon" accessibilityLabel="更多选项" accessibilityRole="button">
              <Icon as={MoreVertical} size={22} />
            </Button>
          )}
          {rightElement}
        </View>
      </View>
    </View>
  );
});
