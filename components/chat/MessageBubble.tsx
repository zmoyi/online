import { memo } from 'react';
import { Text } from '@/components/ui/text';
import type { Message } from '@/lib/chat';
import { formatTimestamp } from '@/lib/chat';
import { View, Pressable, Image } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { CheckCheck } from 'lucide-react-native';

interface MessageBubbleProps {
  message: Message;
  showAvatar?: boolean;
  isNew?: boolean;
  avatarUrl?: string;
}

export const MessageBubble = memo(function MessageBubble({ message, showAvatar = false, isNew = false, avatarUrl }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const hasReasoning = !isUser && message.reasoning && message.reasoning.length > 0;
  const accessibilityLabel = isUser
    ? `我发送的消息: ${message.content}`
    : `AI回复: ${message.content}`;

  if (isUser) {
    // Sent message (user)
    return (
      <View
        className="flex flex-col items-end gap-1 ml-auto max-w-[85%] mb-4"
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="text"
      >
        <View className="bg-primary px-4 py-2.5 rounded-2xl rounded-br-none shadow-sm">
          <Text className="text-sm text-primary-foreground">{message.content}</Text>
        </View>
        <View className="flex flex-row items-center gap-1 px-1">
          <Text className="text-[10px] text-muted-foreground">{formatTimestamp(message.timestamp)}</Text>
          <Icon as={CheckCheck} className="text-primary" size={14} />
        </View>
      </View>
    );
  }

  // Received message (AI)
  return (
    <View
      className="flex flex-row items-end gap-2 max-w-[85%] mb-4"
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="text"
    >
      {showAvatar && avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          className="w-8 h-8 rounded-full"
          alt="AI头像"
        />
      ) : showAvatar && !avatarUrl ? (
        <View className="w-8 h-8 rounded-full bg-primary items-center justify-center">
          <Text className="text-primary-foreground text-xs font-bold">AI</Text>
        </View>
      ) : (
        <View className="w-8 flex-shrink-0" />
      )}
      <View className="flex flex-col gap-1">
        {/* 推理内容显示 */}
        {hasReasoning && (
          <View className="bg-muted/50 px-3 py-2 rounded-lg border border-muted-foreground/20">
            <Text className="text-xs text-muted-foreground italic">
              {message.reasoning}
            </Text>
          </View>
        )}
        {/* 正文内容显示 */}
        <View className="bg-secondary px-4 py-2.5 rounded-2xl rounded-bl-none text-sm border border-border">
          <Text className="text-sm text-foreground">{message.content}</Text>
        </View>
        <Text className="text-[10px] text-muted-foreground px-1">{formatTimestamp(message.timestamp)}</Text>
      </View>
    </View>
  );
});
