import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import type { LucideIcon } from 'lucide-react-native';
import {
  ChevronRight,
  FileText,
  Heart,
  User,
  Bot,
  Brain,
  Sparkles,
} from 'lucide-react-native';
import {
  CORE_FILES,
  getCoreFileUri,
  fileExists,
  type CoreFileName,
} from '@/services/workspace';

// 核心文件配置
const CORE_FILES_CONFIG: {
  key: CoreFileName;
  name: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    key: CORE_FILES.SOUL,
    name: 'SOUL.md',
    description: '人格价值观 - 定义AI的核心价值观和行为准则',
    icon: Heart,
  },
  {
    key: CORE_FILES.IDENTITY,
    name: 'IDENTITY.md',
    description: '身份信息 - 定义AI的名字、性格和说话风格',
    icon: Sparkles,
  },
  {
    key: CORE_FILES.USER,
    name: 'USER.md',
    description: '用户画像 - 记录用户的偏好和重要信息',
    icon: User,
  },
  {
    key: CORE_FILES.AGENTS,
    name: 'AGENTS.md',
    description: '行为协议 - 定义AI的交流规则和边界',
    icon: Bot,
  },
  {
    key: CORE_FILES.MEMORY,
    name: 'MEMORY.md',
    description: '长期记忆 - 存储最重要的记忆和事实',
    icon: Brain,
  },
  {
    key: CORE_FILES.BOOTSTRAP,
    name: 'BOOTSTRAP.md',
    description: '引导配置 - 系统初始化配置（可选）',
    icon: FileText,
  },
];

// 文件信息
interface FileInfo {
  name: string;
  exists: boolean;
  key: CoreFileName;
}

export default function AICoreScreen() {
  const router = useRouter();
  const [files, setFiles] = useState<FileInfo[]>([]);

  // 加载文件列表
  const loadFiles = useCallback(async () => {
    try {
      const fileInfos = await Promise.all(
        CORE_FILES_CONFIG.map(async (config) => {
          const uri = getCoreFileUri(config.key);
          const exists = await fileExists(uri);
          return {
            name: config.name,
            exists,
            key: config.key,
          };
        })
      );
      setFiles(fileInfos);
    } catch (error) {
      console.error('Failed to load files:', error);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar title="AI 核心文件" showBack onBack={() => router.back()} />

        <ScrollView className="flex-1">
          <View className="p-4">
            <Text className="text-sm text-muted-foreground mb-4">
              查看和管理AI的核心配置文件。这些文件定义了AI的人格、记忆和行为方式。
            </Text>

            <View className="bg-card rounded-xl border border-border overflow-hidden">
              {CORE_FILES_CONFIG.map((config, index) => {
                const fileInfo = files.find((f) => f.key === config.key);
                const exists = fileInfo?.exists ?? false;

                return (
                  <Pressable
                    key={config.key}
                    className={`flex-row items-center gap-4 p-4 active:bg-accent ${
                      index < CORE_FILES_CONFIG.length - 1
                        ? 'border-b border-border'
                        : ''
                    }`}
                    onPress={() => {
                      // 使用文件名作为路由参数
                      router.push(`/(stack)/ai-core/${config.key}`);
                    }}>
                    <View
                      className={`w-10 h-10 rounded-full items-center justify-center ${
                        exists ? 'bg-primary/10' : 'bg-muted'
                      }`}>
                      <Icon
                        as={config.icon}
                        className={exists ? 'text-primary' : 'text-muted-foreground'}
                        size={20}
                      />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-base text-foreground font-medium">
                          {config.name}
                        </Text>
                        {!exists && (
                          <View className="bg-muted px-2 py-0.5 rounded">
                            <Text className="text-xs text-muted-foreground">
                              未创建
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-sm text-muted-foreground">
                        {config.description}
                      </Text>
                    </View>
                    <Icon as={ChevronRight} className="text-muted-foreground" size={20} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </>
  );
}
