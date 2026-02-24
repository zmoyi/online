import { useState, useEffect, useCallback, useRef, useMemo, memo } from 'react';
import { View, ScrollView, Pressable, StyleSheet, Animated } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { ChevronRight, FileText, Calendar, Sparkles } from 'lucide-react-native';
import { listDailyLogs } from '@/services/workspace';
import { useColorScheme } from 'nativewind';

const SCREEN_OPTIONS = {
  headerShown: false,
};

// 按月份分组的日志类型
type GroupedLogs = {
  [month: string]: string[];
};

// 月份显示映射
const MONTH_NAMES: Record<string, string> = {
  '01': '一月', '02': '二月', '03': '三月', '04': '四月',
  '05': '五月', '06': '六月', '07': '七月', '08': '八月',
  '09': '九月', '10': '十月', '11': '十一月', '12': '十二月',
};

// 日志卡片组件
const LogCard = memo(function LogCard({
  logFile,
  index,
  onPress,
}: {
  logFile: string;
  index: number;
  onPress: () => void;
}) {
  const cardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(cardAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, [cardAnim, index]);

  const formatDateDisplay = (filename: string) => {
    const dateMatch = filename.match(/(\d{4})-(\d{2})-(\d{2})\.md/);
    if (dateMatch) {
      return `${dateMatch[1]}年${dateMatch[2]}月${dateMatch[3]}日`;
    }
    return filename.replace('.md', '');
  };

  const getWeekday = (filename: string) => {
    const dateMatch = filename.match(/(\d{4})-(\d{2})-(\d{2})\.md/);
    if (dateMatch) {
      const date = new Date(parseInt(dateMatch[1]), parseInt(dateMatch[2]) - 1, parseInt(dateMatch[3]));
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      return weekdays[date.getDay()];
    }
    return '';
  };

  return (
    <Animated.View
      key={logFile}
      style={{
        opacity: cardAnim,
        transform: [
          {
            translateY: cardAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }}>
      <Pressable
        onPress={onPress}
        className="flex-row items-center gap-3 py-4 px-4 rounded-2xl mb-3 bg-card border border-border/50">
        {/* 日期徽章 */}
        <View className="w-14 h-14 rounded-xl items-center justify-center bg-primary/10">
          <Text className="text-xs font-medium text-primary">
            {getWeekday(logFile)}
          </Text>
          <Text className="text-lg font-bold text-primary">
            {logFile.match(/-(\d{2})\.md/)?.[1] || ''}
          </Text>
        </View>

        {/* 内容 */}
        <View className="flex-1">
          <Text className="text-base font-semibold text-card-foreground">
            {formatDateDisplay(logFile)}
          </Text>
          <View className="flex-row items-center gap-1 mt-1">
            <Icon as={FileText} size={12} className="text-muted-foreground" />
            <Text className="text-sm text-muted-foreground">查看对话记录</Text>
          </View>
        </View>

        {/* 箭头 */}
        <Icon as={ChevronRight} size={20} className="text-muted-foreground" />
      </Pressable>
    </Animated.View>
  );
});

// 月份分组组件
const MonthGroup = memo(function MonthGroup({
  monthKey,
  logsInMonth,
  groupIndex,
  onLogPress,
}: {
  monthKey: string;
  logsInMonth: string[];
  groupIndex: number;
  onLogPress: (logFile: string) => void;
}) {
  const groupAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(groupAnim, {
      toValue: 1,
      duration: 400,
      delay: groupIndex * 100,
      useNativeDriver: true,
    }).start();
  }, [groupAnim, groupIndex]);

  const [year, month] = monthKey.split('-');

  return (
    <Animated.View
      style={{
        opacity: groupAnim,
        transform: [
          {
            translateY: groupAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          },
        ],
      }}>
      {/* 月份标题 */}
      <View className="flex-row items-center gap-3 mb-4 mt-6">
        <View className="flex-1 h-px bg-border" />
        <View className="flex-row items-center gap-2 px-2">
          <Icon as={Calendar} size={14} className="text-primary" />
          <Text className="text-sm font-semibold text-primary">
            {year}年 {MONTH_NAMES[month]}
          </Text>
        </View>
        <View className="flex-1 h-px bg-border" />
      </View>

      {/* 日志列表 */}
      <View className="px-1">
        {logsInMonth.map((logFile, index) => (
          <LogCard
            key={logFile}
            logFile={logFile}
            index={index}
            onPress={() => onLogPress(logFile)}
          />
        ))}
      </View>
    </Animated.View>
  );
});

export default function Screen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [logs, setLogs] = useState<string[]>([]);
  const [groupedLogs, setGroupedLogs] = useState<GroupedLogs>({});
  const [isLoading, setIsLoading] = useState(true);

  // 页面淡入动画
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    const dailyLogs = await listDailyLogs();
    const sortedLogs = dailyLogs.sort((a, b) => b.localeCompare(a));

    // 按月份分组
    const grouped: GroupedLogs = {};
    sortedLogs.forEach((logFile) => {
      const dateMatch = logFile.match(/(\d{4})-(\d{2})-\d{2}\.md/);
      if (dateMatch) {
        const monthKey = `${dateMatch[1]}-${dateMatch[2]}`;
        if (!grouped[monthKey]) {
          grouped[monthKey] = [];
        }
        grouped[monthKey].push(logFile);
      }
    });

    setLogs(sortedLogs);
    setGroupedLogs(grouped);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handlePress = (logFile: string) => {
    const dateMatch = logFile.match(/(\d{4}-\d{2}-\d{2})\.md/);
    if (dateMatch) {
      router.push({
        pathname: '/(stack)/daily-log-detail',
        params: { date: dateMatch[1] },
      });
    }
  };

  // 预计算分组数据
  const sortedMonths = useMemo(
    () => Object.keys(groupedLogs).sort((a, b) => b.localeCompare(a)),
    [groupedLogs]
  );

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar title="每日日志" />

        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ScrollView
            className="flex-1 px-4"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}>
            {isLoading ? (
              // 加载状态
              <View className="items-center justify-center py-20">
                <View className="w-20 h-20 rounded-full items-center justify-center bg-primary/10 mb-4">
                  <Icon as={Sparkles} size={32} className="text-primary animate-pulse" />
                </View>
                <Text className="text-muted-foreground">加载中...</Text>
              </View>
            ) : logs.length === 0 ? (
              // 空状态
              <View className="items-center justify-center py-20">
                {/* 空状态装饰 */}
                <View className="w-28 h-28 rounded-full items-center justify-center mb-6 bg-primary/5">
                  <Text className="text-6xl">📝</Text>
                </View>
                <Text className="text-xl font-bold text-foreground mb-2">
                  暂无日志
                </Text>
                <Text className="text-sm text-muted-foreground text-center max-w-xs mb-6">
                  与AI的对话记录将自动保存为每日日志
                </Text>
                {/* 装饰点 */}
                <View className="flex-row gap-2">
                  <View className="w-2 h-2 rounded-full bg-primary/30" />
                  <View className="w-2 h-2 rounded-full bg-primary/50" />
                  <View className="w-2 h-2 rounded-full bg-primary/70" />
                </View>
              </View>
            ) : (
              // 日志列表
              <View className="py-4">
                {/* 统计卡片 */}
                <View className="mb-6">
                  <View className="rounded-2xl p-5 bg-primary/5 border border-primary/10">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-sm text-muted-foreground">累计天数</Text>
                        <Text className="text-4xl font-bold text-primary mt-1">
                          {logs.length}
                        </Text>
                      </View>
                      <View className="w-14 h-14 rounded-2xl bg-primary/10 items-center justify-center">
                        <Icon as={Calendar} size={28} className="text-primary" />
                      </View>
                    </View>
                  </View>
                </View>

                {/* 分组日志 */}
                {sortedMonths.map((monthKey, groupIndex) => (
                  <MonthGroup
                    key={monthKey}
                    monthKey={monthKey}
                    logsInMonth={groupedLogs[monthKey]}
                    groupIndex={groupIndex}
                    onLogPress={handlePress}
                  />
                ))}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </>
  );
}
