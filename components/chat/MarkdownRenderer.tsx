import { memo } from 'react';
import { Markdown as MarkdownText } from 'markdown-to-jsx/native';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import type { ReactNode } from 'react';

interface MarkdownRendererProps {
  content: string;
}

// Markdown 组件属性类型
interface MarkdownComponentProps {
  children?: ReactNode;
  className?: string;
  href?: string;
}

export const MarkdownRenderer = memo(function MarkdownRenderer({ content }: MarkdownRendererProps) {
  if (!content) return null;

  return (
    <MarkdownText
      options={{
        forceBlock: true,
        disableParsingRawHTML: false,
        overrides: {
          // 标题样式
          h1: ({ children }: MarkdownComponentProps) => (
            <Text className="text-xl font-bold text-foreground mb-2 mt-1">{children}</Text>
          ),
          h2: ({ children }: MarkdownComponentProps) => (
            <Text className="text-lg font-bold text-foreground mb-2 mt-1">{children}</Text>
          ),
          h3: ({ children }: MarkdownComponentProps) => (
            <Text className="text-base font-semibold text-foreground mb-1 mt-1">{children}</Text>
          ),
          // 段落
          p: ({ children }: MarkdownComponentProps) => (
            <Text className="text-sm text-foreground mb-2">{children}</Text>
          ),
          // 强调文本
          strong: ({ children }: MarkdownComponentProps) => (
            <Text className="font-bold">{children}</Text>
          ),
          em: ({ children }: MarkdownComponentProps) => (
            <Text className="italic">{children}</Text>
          ),
          // 行内代码
          code: ({ children, className }: MarkdownComponentProps) => {
            const isInline = !className?.includes('language-');
            if (isInline) {
              return (
                <Text className="bg-muted-foreground/20 text-foreground px-1.5 py-0.5 rounded text-xs font-mono">
                  {children}
                </Text>
              );
            }
            return <>{children}</>;
          },
          // 代码块
          pre: ({ children }: MarkdownComponentProps) => (
            <View className="bg-muted-foreground/10 rounded-lg p-3 mb-2 border border-border">
              <Text className="text-xs font-mono text-foreground overflow-auto">
                {children}
              </Text>
            </View>
          ),
          // 链接
          a: ({ children, href }: MarkdownComponentProps) => {
            if (!href) return <Text className="text-primary underline">{children}</Text>;
            return (
              <Text
                className="text-primary underline"
                onPress={() => {
                  // 在实际应用中可以使用 expo-linking 打开链接
                  // Linking.openURL(href);
                }}
              >
                {children}
              </Text>
            );
          },
          // 列表
          ul: ({ children }: MarkdownComponentProps) => (
            <View className="mb-2 pl-4">
              {children}
            </View>
          ),
          ol: ({ children }: MarkdownComponentProps) => (
            <View className="mb-2 pl-4">
              {children}
            </View>
          ),
          li: ({ children }: MarkdownComponentProps) => (
            <Text className="text-sm text-foreground mb-1">• {children}</Text>
          ),
          // 引用
          blockquote: ({ children }: MarkdownComponentProps) => (
            <View className="border-l-4 border-primary pl-3 mb-2">
              <Text className="text-sm text-muted-foreground italic">{children}</Text>
            </View>
          ),
          // 水平线
          hr: () => <View className="h-px bg-border my-3" />,
          // 删除线
          del: ({ children }: MarkdownComponentProps) => (
            <Text className="line-through text-muted-foreground">{children}</Text>
          ),
        },
      }}
    >
      {content}
    </MarkdownText>
  );
});
