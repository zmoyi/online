import { useState, useMemo } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { ChevronDown, ChevronUp, MessageCircle } from 'lucide-react-native';
import type { Message } from '@/lib/chat';

interface ConversationSummaryProps {
  messages: Message[];
  maxItems?: number;
}

interface SummaryItem {
  id: string;
  userPreview: string;
  aiPreview: string;
  fullUser: string;
  fullAi: string;
  timestamp: Date;
}

/**
 * 会话摘要组件
 * 显示最近N条对话的摘要，每条格式：用户: ... → AI: ...
 * 使用卡片样式，点击可展开查看详情
 */
export function ConversationSummary({ messages, maxItems = 4 }: ConversationSummaryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // 将消息配对并生成摘要
  const summaryItems = useMemo<SummaryItem[]>(() => {
    const items: SummaryItem[] = [];

    // 只取最近的消息
    const recentMessages = messages.slice(-maxItems * 2);

    // 配对用户消息和AI回复
    for (let i = 0; i < recentMessages.length - 1; i += 2) {
      const userMsg = recentMessages[i];
      const aiMsg = recentMessages[i + 1];

      if (userMsg?.role === 'user' && aiMsg?.role === 'ai') {
        // 截取预览内容
        const userPreview = userMsg.content.length > 30
          ? userMsg.content.substring(0, 30) + '...'
          : userMsg.content;
        const aiPreview = aiMsg.content.length > 30
          ? aiMsg.content.substring(0, 30) + '...'
          : aiMsg.content;

        items.push({
          id: userMsg.id,
          userPreview,
          aiPreview,
          fullUser: userMsg.content,
          fullAi: aiMsg.content,
          timestamp: aiMsg.timestamp,
        });
      }
    }

    // 只返回最近maxItems条
    return items.slice(-maxItems);
  }, [messages, maxItems]);

  // 如果没有消息，不显示组件
  if (summaryItems.length === 0) {
    return null;
  }

  return (
    <View className="px-4 py-3 border-b border-border/50 bg-card">
      <View className="flex flex-row items-center gap-2 mb-3">
        <Icon as={MessageCircle} className="text-primary" size={16} />
        <Text className="text-sm font-medium text-foreground">最近对话</Text>
      </View>

      <View className="space-y-2">
        {summaryItems.map((item) => {
          const isExpanded = expandedId === item.id;

          return (
            <Pressable
              key={item.id}
              onPress={() => setExpandedId(isExpanded ? null : item.id)}
              className={`
                p-3 rounded-lg border transition-all duration-200
                ${isExpanded
                  ? 'bg-primary/10 border-primary/30'
                  : 'bg-muted/30 border-border hover:bg-muted/50'
                }
              `}
            >
              {/* 折叠状态 - 显示预览 */}
              {!isExpanded && (
                <View className="flex flex-row items-center gap-2">
                  <Text className="text-xs text-muted-foreground flex-1" numberOfLines={1}>
                    <Text className="font-medium text-foreground">我:</Text> {item.userPreview}
                  </Text>
                  <Text className="text-xs text-muted-foreground">→</Text>
                  <Text className="text-xs text-muted-foreground flex-1" numberOfLines={1}>
                    <Text className="font-medium text-primary">AI:</Text> {item.aiPreview}
                  </Text>
                  <Icon
                    as={ChevronDown}
                    className="text-muted-foreground"
                    size={14}
                  />
                </View>
              )}

              {/* 展开状态 - 显示完整内容 */}
              {isExpanded && (
                <View className="space-y-2">
                  <View className="flex flex-row items-start gap-2">
                    <Text className="text-xs font-medium text-foreground">我:</Text>
                    <Text className="text-xs text-foreground flex-1">{item.fullUser}</Text>
                  </View>
                  <View className="flex flex-row items-start gap-2">
                    <Text className="text-xs font-medium text-primary">AI:</Text>
                    <Text className="text-xs text-foreground flex-1">{item.fullAi}</Text>
                  </View>
                  <View className="flex flex-row justify-end pt-1">
                    <Icon
                      as={ChevronUp}
                      className="text-muted-foreground"
                      size={14}
                    />
                  </View>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
