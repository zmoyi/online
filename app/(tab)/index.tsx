import { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { MessageCircle, Sparkles, Heart, Star } from 'lucide-react-native';
import { AIStatusIndicator, type AIStatusType } from '@/components/chat/AIStatusIndicator';
import { getLatestMessages, type StoredMessage } from '@/lib/message-store';
import { Message } from '@/lib/chat';
import { loadConfig } from '@/services/ai';
import { getAIIdentity } from '@/services/personality';
import { summarizeRecentConversations } from '@/services/summarizer';
import { useColorScheme } from 'nativewind';

// 主对话ID
const MAIN_CONVERSATION_ID = 'main-chat';

const SCREEN_OPTIONS = {
  headerShown: false,
};

export default function Screen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  // 动画值
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  // 脉冲动画效果
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // 浮动动画
  useEffect(() => {
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    float.start();
    return () => float.stop();
  }, [floatAnim]);

  // 按钮按下动画
  const handleButtonPressIn = () => {
    Animated.spring(buttonScale, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handleButtonPressOut = () => {
    Animated.spring(buttonScale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  // 消息状态
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [config, setConfig] = useState<Awaited<ReturnType<typeof loadConfig>> | null>(null);

  // AI 状态
  const [aiStatus, setAiStatus] = useState<AIStatusType>('waiting');
  const [aiName, setAiName] = useState<string>('AI');
  const [lastAiMessage, setLastAiMessage] = useState<string>('');

  // 会话摘要
  const [conversationSummary, setConversationSummary] = useState<string>('');
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  // 加载消息和配置
  useEffect(() => {
    const loadData = async () => {
      try {
        // 加载配置
        const cfg = await loadConfig();
        setConfig(cfg);

        // 加载AI身份
        const identity = await getAIIdentity();
        setAiName(identity.aiName);

        // 加载最近的消息
        const storedMessages = await getLatestMessages(MAIN_CONVERSATION_ID, 20);
        if (storedMessages.length > 0) {
          const msgs: Message[] = storedMessages.map((m: StoredMessage) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          }));
          setMessages(msgs);

          // 获取最后一条AI消息
          const lastAi = storedMessages
            .filter((m: StoredMessage) => m.role === 'ai')
            .pop();
          if (lastAi) {
            setLastAiMessage(lastAi.content);
          }

          // 如果有未完成的AI消息（空内容），显示思考中
          const lastMessage = storedMessages[storedMessages.length - 1];
          if (lastMessage?.role === 'ai' && !lastMessage.content) {
            setAiStatus('responding');
          }
        }

        // 如果有配置，加载会话摘要
        if (cfg) {
          setIsLoadingSummary(true);
          const summaryResult = await summarizeRecentConversations(cfg, MAIN_CONVERSATION_ID);
          if (summaryResult.success) {
            setConversationSummary(summaryResult.summary);
          }
          setIsLoadingSummary(false);
        }
      } catch (error) {
        console.error('[Index] 加载数据失败:', error);
      } finally {
        setIsLoadingMessages(false);
      }
    };

    loadData();
  }, []);

  const handleStartChat = () => {
    router.push('/(stack)/chats');
  };

  // 是否显示空状态
  const showEmptyState = !isLoadingMessages && messages.length === 0;

  return (
    <>
      <Stack.Screen options={SCREEN_OPTIONS} />
      <View className="flex-1 bg-background">
        <TopBar title="聊天" showThemeToggle />

        {/* AI状态指示器 */}
        <AIStatusIndicator status={aiStatus} aiName={aiName} />

        <View className="flex-1 px-6">
          {/* 欢迎区域或空状态 */}
          {showEmptyState ? (
            <View className="flex-1 items-center justify-center">
              {/* Welcome Icon - 脉冲+浮动动画 */}
              <Animated.View
                style={{
                  transform: [
                    { scale: pulseAnim },
                    { translateY: floatAnim },
                  ],
                }}>
                {/* 外圈光晕效果 */}
                <View className="absolute inset-0 rounded-full bg-primary/20 scale-150" />
                {/* 主图标容器 */}
                <View className="w-28 h-28 rounded-full bg-primary items-center justify-center shadow-lg shadow-primary/30">
                  <Icon as={Sparkles} size={56} className="text-primary-foreground" />
                </View>
              </Animated.View>

              {/* Welcome Text */}
              <Text className="text-3xl font-bold text-foreground text-center mt-12 mb-3">
                欢迎回来
              </Text>
              <Text className="text-base text-muted-foreground text-center mb-8 max-w-xs leading-relaxed">
                与{aiName}分享你的想法，感受温暖陪伴
              </Text>

              {/* 装饰性星星 */}
              <View className="flex-row gap-4 mb-8">
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Icon as={Heart} size={20} className="text-primary" />
                </Animated.View>
                <Icon as={Star} size={16} className="text-amber-500 mt-1" />
              </View>

              {/* Start Chat Button */}
              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <Button
                  variant="default"
                  size="lg"
                  accessibilityLabel="开始聊天"
                  accessibilityHint="点击进入聊天页面"
                  onPress={handleStartChat}
                  onPressIn={handleButtonPressIn}
                  onPressOut={handleButtonPressOut}>
                  <Icon as={MessageCircle} size={24} />
                  <Text className="text-lg font-semibold ml-2">开始聊天</Text>
                </Button>
              </Animated.View>

              {/* 底部装饰 */}
              <View className="mt-12 items-center">
                <View className="flex-row gap-2">
                  <View className="w-2 h-2 rounded-full bg-primary/40" />
                  <View className="w-2 h-2 rounded-full bg-primary/60" />
                  <View className="w-2 h-2 rounded-full bg-primary/80" />
                </View>
              </View>
            </View>
          ) : (
            <View className="flex-1 items-center justify-end pb-10">
              {/* AI会话摘要 */}
              {!isLoadingSummary && conversationSummary && (
                <Animated.View
                  style={{
                    transform: [{ scale: pulseAnim }],
                  }}
                  className="w-full mb-8 p-5 rounded-2xl bg-card border border-border/50 shadow-sm">
                  <View className="flex-row items-center gap-2 mb-3">
                    <View className="w-2 h-2 rounded-full bg-primary" />
                    <Text className="text-xs text-muted-foreground font-medium">会话摘要</Text>
                  </View>
                  <Text className="text-sm text-card-foreground leading-relaxed">
                    {conversationSummary}
                  </Text>
                </Animated.View>
              )}

              {/* Start Chat Button */}
              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <Button
                  variant="default"
                  size="lg"
                  accessibilityLabel="继续聊天"
                  accessibilityHint="点击继续与AI聊天"
                  onPress={handleStartChat}
                  onPressIn={handleButtonPressIn}
                  onPressOut={handleButtonPressOut}>
                  <Icon as={MessageCircle} size={24} />
                  <Text className="text-lg font-semibold ml-2">继续聊天</Text>
                </Button>
              </Animated.View>
            </View>
          )}
        </View>
      </View>
    </>
  );
}
