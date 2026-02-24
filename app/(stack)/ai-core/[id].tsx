import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Save, Edit3, Heart, User, Bot, Brain, Sparkles, FileText, Loader2 } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  CORE_FILES,
  getCoreFileUri,
  readCoreFile,
  writeCoreFile,
  fileExists,
  type CoreFileName,
} from '@/services/workspace';

// 核心文件配置映射
const CORE_FILES_CONFIG: Record<string, {
  name: string;
  description: string;
  icon: LucideIcon;
}> = {
  [CORE_FILES.SOUL]: {
    name: 'SOUL.md',
    description: '人格价值观 - 定义AI的核心价值观和行为准则',
    icon: Heart,
  },
  [CORE_FILES.IDENTITY]: {
    name: 'IDENTITY.md',
    description: '身份信息 - 定义AI的名字、性格和说话风格',
    icon: Sparkles,
  },
  [CORE_FILES.USER]: {
    name: 'USER.md',
    description: '用户画像 - 记录用户的偏好和重要信息',
    icon: User,
  },
  [CORE_FILES.AGENTS]: {
    name: 'AGENTS.md',
    description: '行为协议 - 定义AI的交流规则和边界',
    icon: Bot,
  },
  [CORE_FILES.MEMORY]: {
    name: 'MEMORY.md',
    description: '长期记忆 - 存储最重要的记忆和事实',
    icon: Brain,
  },
  [CORE_FILES.BOOTSTRAP]: {
    name: 'BOOTSTRAP.md',
    description: '引导配置 - 系统初始化配置',
    icon: FileText,
  },
};

// 验证是否是有效的核心文件
function isValidCoreFile(fileName: string): fileName is CoreFileName {
  return Object.values(CORE_FILES).includes(fileName as CoreFileName);
}

export default function AICoreDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exists, setExists] = useState(false);

  // 加载文件内容
  const loadContent = useCallback(async () => {
    if (!id || !isValidCoreFile(id)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const fileExistsResult = await fileExists(getCoreFileUri(id));
      setExists(fileExistsResult);

      if (fileExistsResult) {
        const fileContent = await readCoreFile(id);
        setContent(fileContent || '');
      } else {
        setContent('');
      }
    } catch (error) {
      console.error('Failed to load file:', error);
      setContent('');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  // 保存文件
  const handleSave = async () => {
    if (!id || !isValidCoreFile(id)) return;

    setSaving(true);
    try {
      const success = await writeCoreFile(id, content);
      if (success) {
        setExists(true);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Failed to save file:', error);
    } finally {
      setSaving(false);
    }
  };

  // 获取文件配置
  const config = id ? CORE_FILES_CONFIG[id] : null;

  if (!id || !config) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 bg-background items-center justify-center">
          <Text className="text-muted-foreground">文件不存在</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title={config.name}
          showBack
          onBack={() => router.back()}
          rightElement={
            <Pressable
              onPress={isEditing ? handleSave : () => setIsEditing(!isEditing)}
              disabled={saving}
              className="p-2">
              {saving ? (
                <Icon as={Loader2} className="text-primary animate-spin" size={20} />
              ) : (
                <Icon as={isEditing ? Save : Edit3} className="text-primary" size={20} />
              )}
            </Pressable>
          }
        />

        <ScrollView className="flex-1 pb-24">
          {/* File Info */}
          <View className="px-4 py-4 border-b border-border">
            <Text className="text-sm text-muted-foreground">{config.description}</Text>
            {!exists && (
              <View className="mt-2 bg-muted px-3 py-2 rounded-lg">
                <Text className="text-sm text-muted-foreground">
                  此文件尚未创建，点击编辑按钮创建文件
                </Text>
              </View>
            )}
          </View>

          {/* Content */}
          <View className="p-4">
            {loading ? (
              <View className="items-center justify-center py-12">
                <Icon as={Loader2} className="text-muted-foreground animate-spin" size={24} />
              </View>
            ) : isEditing ? (
              // 编辑模式 - 使用 Pressable + TextInput 模拟
              <View className="bg-card border border-border rounded-xl p-4">
                <Pressable
                  className="min-h-[300px]"
                  onPress={() => {
                    // 这里可以添加更复杂的编辑功能
                    // 目前作为占位符
                  }}>
                  <Text className="text-sm text-muted-foreground mb-2">
                    当前为只读模式，请在下方输入框编辑内容
                  </Text>
                  <View className="bg-muted/30 rounded-lg p-3">
                    <Text className="text-sm font-mono text-foreground whitespace-pre-wrap">
                      {content || '（文件为空）'}
                    </Text>
                  </View>
                </Pressable>
              </View>
            ) : (
              // 查看模式
              <View className="bg-card border border-border rounded-xl p-4">
                {content ? (
                  <Text className="text-sm font-mono text-foreground whitespace-pre-wrap">
                    {content}
                  </Text>
                ) : (
                  <View className="items-center justify-center py-8">
                    <Icon as={config.icon} className="text-muted-foreground mb-2" size={32} />
                    <Text className="text-muted-foreground">文件内容为空</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </>
  );
}
