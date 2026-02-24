import { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import {
  Brain,
  Ear,
  Clock3,
  MessageSquareText,
  Sparkles,
} from 'lucide-react-native';

export type AIStatusType = 'thinking' | 'listening' | 'waiting' | 'responding';

interface AIStatusIndicatorProps {
  status: AIStatusType;
  aiName?: string;
}

interface StatusConfig {
  icon: typeof Brain;
  label: string;
  color: string;
  animation: 'pulse' | 'bounce' | 'rotate' | 'fade';
}

/**
 * AI状态指示器
 * 显示AI当前状态：思考中、倾听中、期待回复、回复中
 * 使用动画效果增强交互体验
 */
export function AIStatusIndicator({ status, aiName = 'AI' }: AIStatusIndicatorProps) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(1)).current;

  // 根据状态获取配置
  const getStatusConfig = (s: AIStatusType): StatusConfig => {
    switch (s) {
      case 'thinking':
        return {
          icon: Brain,
          label: `${aiName}正在思考...`,
          color: 'text-amber-500',
          animation: 'pulse',
        };
      case 'listening':
        return {
          icon: Ear,
          label: `${aiName}正在倾听`,
          color: 'text-blue-500',
          animation: 'bounce',
        };
      case 'waiting':
        return {
          icon: Clock3,
          label: `${aiName}期待你的回复`,
          color: 'text-muted-foreground',
          animation: 'fade',
        };
      case 'responding':
        return {
          icon: MessageSquareText,
          label: `${aiName}正在回复`,
          color: 'text-green-500',
          animation: 'pulse',
        };
      default:
        return {
          icon: Sparkles,
          label: `${aiName}在线`,
          color: 'text-primary',
          animation: 'fade',
        };
    }
  };

  const config = getStatusConfig(status);

  // 动画效果
  useEffect(() => {
    let animation: Animated.CompositeAnimation;

    switch (config.animation) {
      case 'pulse':
        // 脉冲动画：大小和透明度变化
        animation = Animated.loop(
          Animated.sequence([
            Animated.parallel([
              Animated.timing(animatedValue, {
                toValue: 1,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.timing(opacityValue, {
                toValue: 0.6,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
            ]),
            Animated.parallel([
              Animated.timing(animatedValue, {
                toValue: 0,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.timing(opacityValue, {
                toValue: 1,
                duration: 800,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
            ]),
          ])
        );
        break;

      case 'bounce':
        // 弹跳动画：上下移动
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(animatedValue, {
              toValue: -8,
              duration: 500,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(animatedValue, {
              toValue: 0,
              duration: 500,
              easing: Easing.bounce,
              useNativeDriver: true,
            }),
          ])
        );
        break;

      case 'rotate':
        // 旋转动画
        animation = Animated.loop(
          Animated.timing(animatedValue, {
            toValue: 360,
            duration: 2000,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        );
        break;

      case 'fade':
      default:
        // 淡入淡出动画
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(opacityValue, {
              toValue: 0.4,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 1,
              duration: 1000,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ])
        );
        break;
    }

    animation.start();

    return () => {
      animation.stop();
    };
  }, [config.animation, animatedValue, opacityValue]);

  // 根据动画类型计算样式
  const getAnimatedStyle = () => {
    switch (config.animation) {
      case 'pulse':
        return {
          transform: [
            {
              scale: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.15],
              }),
            },
          ],
          opacity: opacityValue,
        };
      case 'bounce':
        return {
          transform: [{ translateY: animatedValue }],
          opacity: 1,
        };
      case 'rotate':
        return {
          transform: [
            {
              rotate: animatedValue.interpolate({
                inputRange: [0, 360],
                outputRange: ['0deg', '360deg'],
              }),
            },
          ],
          opacity: 1,
        };
      case 'fade':
      default:
        return {
          transform: [{ scale: 1 }],
          opacity: opacityValue,
        };
    }
  };

  return (
    <View className="px-4 py-2 bg-muted/30 border-b border-border/30">
      <View className="flex flex-row items-center gap-2">
        <Animated.View style={getAnimatedStyle()}>
          <Icon
            as={config.icon}
            className={config.color}
            size={20}
          />
        </Animated.View>
        <Text className="text-sm text-muted-foreground">
          {config.label}
        </Text>
        {/* 状态指示点 */}
        <View className="flex flex-row gap-1 ml-auto">
          {[0, 1, 2].map((i) => (
            <Animated.View
              key={i}
              style={{
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor:
                  status === 'responding'
                    ? '#22c55e'
                    : status === 'thinking'
                    ? '#f59e0b'
                    : status === 'listening'
                    ? '#3b82f6'
                    : '#9ca3af',
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
