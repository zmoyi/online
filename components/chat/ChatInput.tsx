import { useState, memo, useCallback, useMemo } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Send } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  input?: string;
  onInputChange?: (text: string) => void;
}

export const ChatInput = memo(function ChatInput({
  onSend,
  disabled = false,
  input: externalInput,
  onInputChange: externalOnInputChange,
}: ChatInputProps) {
  const [internalText, setInternalText] = useState('');

  // Use external input if provided, otherwise use internal state
  const text = externalInput ?? internalText;
  const setText = externalOnInputChange ?? setInternalText;

  // 发送按钮动画
  const sendButtonScale = useSharedValue(1);

  const sendButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendButtonScale.value }],
  }));

  const handleSendButtonPressIn = useCallback(() => {
    if (!disabled && text.trim()) {
      sendButtonScale.value = withSpring(0.85, {
        damping: 15,
        stiffness: 300,
      });
    }
  }, [disabled, text, sendButtonScale]);

  const handleSendButtonPressOut = useCallback(() => {
    sendButtonScale.value = withSpring(1, {
      damping: 15,
      stiffness: 300,
    });
  }, [sendButtonScale]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (trimmed) {
      onSend(trimmed);
      setText('');
    }
  }, [text, onSend, setText]);

  const handleChangeText = useCallback((newText: string) => {
    setText(newText);
  }, [setText]);

  const isDisabled = disabled || !text.trim();

  return (
    <View className="flex-row items-center gap-2 p-4 bg-background border-t border-border">
      {/* Input field */}
      <View className="flex-1">
        <TextInput
          className="w-full bg-muted border-none rounded-full px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground"
          placeholder="发送消息..."
          placeholderTextColor="hsl(0 0% 63.9%)"
          value={text}
          onChangeText={handleChangeText}
          multiline
          maxLength={1000}
          editable={!disabled}
          accessibilityLabel="聊天输入框"
          accessibilityHint="输入您想发送的消息"
        />
      </View>

      {/* Send button */}
      <Animated.View style={sendButtonAnimatedStyle}>
        <Pressable
          onPress={handleSend}
          onPressIn={handleSendButtonPressIn}
          onPressOut={handleSendButtonPressOut}
          disabled={isDisabled}
          accessibilityLabel="发送消息"
          accessibilityRole="button"
          accessibilityState={{ disabled: isDisabled }}
          className="flex items-center justify-center w-11 h-11 rounded-full bg-primary disabled:opacity-50">
          <Icon as={Send} className="text-primary-foreground" size={20} />
        </Pressable>
      </Animated.View>
    </View>
  );
});
