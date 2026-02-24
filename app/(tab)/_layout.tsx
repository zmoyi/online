import { Tabs } from 'expo-router';
import { View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { MessageCircle, Heart, Settings, FileText, TrendingUp } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { Route } from '@react-navigation/native';
import type { LucideIcon } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();

  return (
    <View
      className="flex-row"
      style={{
        backgroundColor: colorScheme === 'dark' ? 'hsl(0 0% 3.9%)' : 'hsl(0 0% 100%)',
        borderTopColor: colorScheme === 'dark' ? 'hsl(0 0% 14.9%)' : 'hsl(0 0% 89.8%)',
        borderTopWidth: 1,
        paddingBottom: insets.bottom,
      }}>
      {state.routes.map((route: Route<string>, index: number) => {
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const icons: Record<string, LucideIcon> = {
          index: MessageCircle,
          milestones: Heart,
          'daily-logs': FileText,
          emotions: TrendingUp,
          settings: Settings,
        };

        const labels: Record<string, string> = {
          index: '聊天',
          milestones: '记忆',
          'daily-logs': '日志',
          emotions: '情绪',
          settings: '设置',
        };

        const iconName = route.name as string;
        const IconComponent = icons[iconName] || MessageCircle;
        const label = labels[iconName] || '聊天';

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityLabel={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            className="flex-1 items-center justify-center py-3 min-h-[44px]">
            <Icon
              as={IconComponent}
              size={24}
              className={isFocused ? 'text-primary' : 'text-muted-foreground'}
            />
            <Text
              className={`text-xs mt-1 ${
                isFocused ? 'text-primary font-medium' : 'text-muted-foreground'
              }`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
      tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: '聊天' }} />
      <Tabs.Screen name="milestones" options={{ title: '记忆' }} />
      <Tabs.Screen name="daily-logs" options={{ title: '日志' }} />
      <Tabs.Screen name="emotions" options={{ title: '情绪' }} />
      <Tabs.Screen name="settings" options={{ title: '设置' }} />
    </Tabs>
  );
}
