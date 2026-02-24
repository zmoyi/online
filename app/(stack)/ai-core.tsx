import { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Text } from '@/components/ui/text';
import { TopBar } from '@/components/ui/TopBar';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  CORE_FILES,
  getWorkspaceUri,
  readCoreFile,
  fileExists,
  initWorkspace,
  exportAndSharePersonality,
  getExportableFiles,
  type CoreFileName,
} from '@/services/workspace';
import {
  FileText,
  Settings,
  Terminal,
  Settings2,
  HardDrive,
  Heart,
  User,
  Wrench,
  ChevronRight,
  Download,
  Share2,
  Check,
} from 'lucide-react-native';

interface AICoreFile {
  id: string;
  name: string;
  fileName: CoreFileName;
  description: string;
  exists: boolean;
  icon: string;
}

const CORE_FILE_CONFIGS: Omit<AICoreFile, 'exists'>[] = [
  {
    id: 'soul',
    name: 'SOUL.md',
    fileName: CORE_FILES.SOUL,
    description: '核心价值观定义AI的人格特质和情感模型',
    icon: 'heart',
  },
  {
    id: 'identity',
    name: 'IDENTITY.md',
    fileName: CORE_FILES.IDENTITY,
    description: 'AI身份信息，定义角色的身份和背景故事',
    icon: 'user',
  },
  {
    id: 'user',
    name: 'USER.md',
    fileName: CORE_FILES.USER,
    description: '用户画像，记录用户的相关信息',
    icon: 'settings',
  },
  {
    id: 'agents',
    name: 'AGENTS.md',
    fileName: CORE_FILES.AGENTS,
    description: '行为协议，定义AI的记忆和交流规则',
    icon: 'wrench',
  },
  {
    id: 'memory',
    name: 'MEMORY.md',
    fileName: CORE_FILES.MEMORY,
    description: '长期核心记忆，存储最重要的记忆',
    icon: 'settings2',
  },
];

export default function AICoreScreen() {
  const router = useRouter();
  const [files, setFiles] = useState<AICoreFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<AICoreFile | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // 导出人格文件
  const handleExport = async () => {
    // 检查是否有可导出的文件
    const exportableFiles = await getExportableFiles();
    const hasFiles = Object.values(exportableFiles).some(v => v !== null);

    if (!hasFiles) {
      Alert.alert('提示', '没有可导出的人格文件');
      return;
    }

    setIsExporting(true);
    setExportStatus('idle');

    try {
      const result = await exportAndSharePersonality();

      if (result.success) {
        setExportStatus('success');
        // 延迟重置状态
        setTimeout(() => setExportStatus('idle'), 2000);
      } else {
        setExportStatus('error');
        Alert.alert('导出失败', result.error || '未知错误');
        setTimeout(() => setExportStatus('idle'), 2000);
      }
    } catch (error) {
      setExportStatus('error');
      Alert.alert('导出失败', '导出过程中发生错误');
      setTimeout(() => setExportStatus('idle'), 2000);
    } finally {
      setIsExporting(false);
    }
  };

  // 加载核心文件列表
  useEffect(() => {
    async function loadFiles() {
      try {
        // 确保工作区已初始化
        await initWorkspace();

        // 检查每个文件是否存在
        const filesWithExists = await Promise.all(
          CORE_FILE_CONFIGS.map(async (config) => {
            const uri = `${getWorkspaceUri()}${config.fileName}`;
            const exists = await fileExists(uri);
            return {
              ...config,
              exists,
            };
          })
        );

        setFiles(filesWithExists);
      } catch (error) {
        console.error('Failed to load core files:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadFiles();
  }, []);

  // 加载文件内容
  const loadFileContent = async (file: AICoreFile) => {
    const content = await readCoreFile(file.fileName);
    setFileContent(content || '文件内容为空');
  };

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'settings':
        return Settings;
      case 'terminal':
        return Terminal;
      case 'settings_input_component':
        return Settings2;
      case 'heart':
        return Heart;
      case 'user':
        return User;
      case 'wrench':
        return Wrench;
      default:
        return FileText;
    }
  };

  const handleFilePress = async (file: AICoreFile) => {
    if (!file.exists) {
      // 文件不存在，可以选择提示用户
      return;
    }
    await loadFileContent(file);
    setSelectedFile(file);
    setIsDialogOpen(true);
  };

  const renderFileItem = (item: AICoreFile, index: number) => {
    const IconComponent = getIconComponent(item.icon);

    return (
      <Pressable
        key={item.id}
        className={`bg-card border border-border rounded-xl p-4 ${
          index < files.length - 1 ? 'mb-3' : ''
        }`}
        onPress={() => handleFilePress(item)}
      >
        <View className="flex-row items-center gap-3">
          <View className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            item.exists ? 'bg-primary/10' : 'bg-muted'
          }`}>
            <Icon
              as={IconComponent}
              className={item.exists ? 'text-primary' : 'text-muted-foreground'}
              size={20}
            />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-foreground">{item.name}</Text>
            <Text className="text-xs text-muted-foreground mt-1">
              {item.description}
            </Text>
            <Text className={`text-xs mt-1 ${
              item.exists ? 'text-green-500' : 'text-orange-500'
            }`}>
              {item.exists ? '已创建' : '未创建'}
            </Text>
          </View>
          <Icon as={ChevronRight} className="text-muted-foreground" size={20} />
        </View>
      </Pressable>
    );
  };

  // 统计已创建的文件数量
  const existingFilesCount = files.filter(f => f.exists).length;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-background">
        <TopBar
          title="核心文件"
          showBack
          onBack={() => router.back()}
          rightElement={
            <Button
              variant="ghost"
              size="sm"
              onPress={handleExport}
              disabled={isExporting || existingFilesCount === 0}
              className="flex-row items-center gap-1"
            >
              {isExporting ? (
                <ActivityIndicator size="small" className="text-primary" />
              ) : exportStatus === 'success' ? (
                <Icon as={Check} className="text-green-500" size={18} />
              ) : (
                <Icon as={Download} className="text-primary" size={18} />
              )}
              <Text className={`text-sm ${
                exportStatus === 'success' ? 'text-green-500' :
                exportStatus === 'error' ? 'text-red-500' :
                'text-primary'
              }`}>
                {isExporting ? '导出中' : exportStatus === 'success' ? '已导出' : '导出'}
              </Text>
            </Button>
          }
        />

        <ScrollView className="flex-1 pb-24">
          {/* Existing Files List */}
          <View className="px-4 py-2">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                核心配置文件
              </Text>
              <View className="bg-primary/20 px-2 py-0.5 rounded-full">
                <Text className="text-xs text-primary font-medium">
                  {existingFilesCount} / {files.length} 已创建
                </Text>
              </View>
            </View>

            {isLoading ? (
              <View className="py-8">
                <Text className="text-center text-muted-foreground">加载中...</Text>
              </View>
            ) : (
              <View className="space-y-3">
                {files.map((item, index) => renderFileItem(item, index))}
              </View>
            )}
          </View>

          {/* Stats Section */}
          <View className="p-4 grid grid-cols-2 gap-3">
            <View className="bg-primary/5 border border-primary/10 rounded-xl p-3">
              <View className="flex-row items-center gap-2 mb-1">
                <Icon as={HardDrive} className="text-primary" size={12} />
                <Text className="text-[10px] uppercase font-bold text-primary/70 tracking-widest">
                  已创建文件
                </Text>
              </View>
              <Text className="text-xl font-bold">{existingFilesCount}</Text>
            </View>
            <View className="bg-muted border border-border rounded-xl p-3">
              <View className="flex-row items-center gap-2 mb-1">
                <Icon as={Settings2} className="text-muted-foreground" size={12} />
                <Text className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">
                  总文件数
                </Text>
              </View>
              <Text className="text-xl font-bold">{files.length}</Text>
            </View>
          </View>
        </ScrollView>
      </View>

      {/* 文件内容 Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedFile?.name}</DialogTitle>
            <DialogDescription>{selectedFile?.description}</DialogDescription>
          </DialogHeader>
          <ScrollView className="max-h-[50vh]">
            <Text className="text-sm text-foreground font-mono whitespace-pre-wrap">
              {fileContent}
            </Text>
          </ScrollView>
        </DialogContent>
      </Dialog>
    </>
  );
}
