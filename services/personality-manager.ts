/**
 * 人格管理服务
 *
 * 提供人格文件的导出、导入和重置功能
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Share } from 'react-native';
import { getWorkspaceUri, getCoreFileUri, CORE_FILES, fileExists, readFile, writeFile, getMemoryDirUri, listDailyLogs, readDailyLog } from './workspace';

// 人格文件类型
export type PersonalityFile = 'SOUL' | 'IDENTITY' | 'USER' | 'AGENTS' | 'MEMORY';

// 导出的数据结构
export interface ExportedPersonality {
  version: string;
  exportedAt: string;
  files: {
    SOUL: string | null;
    IDENTITY: string | null;
    USER: string | null;
    AGENTS: string | null;
    MEMORY: string | null;
  };
}

// ==================== 导出功能 ====================

/**
 * 读取所有核心人格文件
 */
export async function readAllPersonalityFiles(): Promise<{
  SOUL: string | null;
  IDENTITY: string | null;
  USER: string | null;
  AGENTS: string | null;
  MEMORY: string | null;
}> {
  const [soul, identity, user, agents, memory] = await Promise.all([
    readFile(getCoreFileUri(CORE_FILES.SOUL)),
    readFile(getCoreFileUri(CORE_FILES.IDENTITY)),
    readFile(getCoreFileUri(CORE_FILES.USER)),
    readFile(getCoreFileUri(CORE_FILES.AGENTS)),
    readFile(getCoreFileUri(CORE_FILES.MEMORY)),
  ]);

  return {
    SOUL: soul,
    IDENTITY: identity,
    USER: user,
    AGENTS: agents,
    MEMORY: memory,
  };
}

/**
 * 导出人格文件为 JSON 格式
 */
export async function exportPersonality(): Promise<ExportedPersonality | null> {
  try {
    const files = await readAllPersonalityFiles();

    const exportData: ExportedPersonality = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      files,
    };

    return exportData;
  } catch (error) {
    console.error('Failed to export personality:', error);
    return null;
  }
}

/**
 * 将导出的数据保存为临时文件并分享
 */
export async function exportAndSharePersonality(): Promise<boolean> {
  try {
    const data = await exportPersonality();
    if (!data) {
      return false;
    }

    const jsonString = JSON.stringify(data, null, 2);
    const fileName = `personality_${new Date().toISOString().split('T')[0]}.json`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

    // 写入临时文件
    await FileSystem.writeAsStringAsync(fileUri, jsonString, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // 使用 React Native 的 Share API
    try {
      const result = await Share.share({
        message: jsonString,
        title: '导出人格配置',
      });

      return result.action === Share.sharedAction;
    } catch (shareError) {
      console.warn('Share cancelled or failed:', shareError);
      // 即使分享失败，文件已经保存成功
      return true;
    }
  } catch (error) {
    console.error('Failed to export and share personality:', error);
    return false;
  }
}

// ==================== ZIP 导出功能 ====================

/**
 * 导出人格和记忆文件为 ZIP 格式
 * @param includeMemory 是否包含记忆文件
 */
export async function exportPersonalityAsZip(includeMemory: boolean = true): Promise<{
  success: boolean;
  filePath?: string;
  error?: string;
}> {
  try {
    const workspaceUri = getWorkspaceUri();

    // 创建临时目录用于打包
    const tempDir = `${FileSystem.cacheDirectory}personality_export_${Date.now()}/`;
    const tempDirInfo = await FileSystem.getInfoAsync(tempDir);

    // 如果临时目录存在，先删除
    if (tempDirInfo.exists) {
      await FileSystem.deleteAsync(tempDir, { idempotent: true });
    }

    // 创建临时目录
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

    // 创建人格文件目录
    const personalityDir = `${tempDir}personality/`;
    await FileSystem.makeDirectoryAsync(personalityDir, { intermediates: true });

    // 需要导出的人格文件
    const personalityFiles: Array<{ key: string; filename: string }> = [
      { key: 'SOUL', filename: 'SOUL.md' },
      { key: 'IDENTITY', filename: 'IDENTITY.md' },
      { key: 'USER', filename: 'USER.md' },
      { key: 'AGENTS', filename: 'AGENTS.md' },
      { key: 'MEMORY', filename: 'MEMORY.md' },
    ];

    let exportedCount = 0;

    // 复制人格文件
    for (const { key, filename } of personalityFiles) {
      const sourceUri = getCoreFileUri(filename as any);
      const content = await readFile(sourceUri);

      if (content !== null) {
        const destUri = `${personalityDir}${filename}`;
        await writeFile(destUri, content);
        exportedCount++;
      }
    }

    // 如果需要包含记忆文件
    if (includeMemory) {
      const memoryDir = `${tempDir}memory/`;
      await FileSystem.makeDirectoryAsync(memoryDir, { intermediates: true });

      // 复制每日日志
      const dailyLogs = await listDailyLogs();
      for (const logFile of dailyLogs) {
        const content = await readDailyLog(new Date(logFile.replace('.md', '')));
        if (content !== null) {
          const destUri = `${memoryDir}${logFile}`;
          await writeFile(destUri, content);
        }
      }

      // 复制核心记忆文件 MEMORY.md
      const memoryContent = await readFile(getCoreFileUri(CORE_FILES.MEMORY));
      if (memoryContent !== null) {
        await writeFile(`${memoryDir}MEMORY.md`, memoryContent);
      }
    }

    if (exportedCount === 0) {
      return {
        success: false,
        error: '没有找到可导出的人格文件',
      };
    }

    // 生成 ZIP 文件名
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const zipFileName = `personality_backup_${timestamp}.zip`;
    const zipSourceDir = tempDir;
    const zipDestUri = `${FileSystem.cacheDirectory}${zipFileName}`;

    // 删除已存在的 ZIP 文件（如果存在）
    const zipInfo = await FileSystem.getInfoAsync(zipDestUri);
    if (zipInfo.exists) {
      await FileSystem.deleteAsync(zipDestUri, { idempotent: true });
    }

    // 使用 react-native-zip-archive 创建 ZIP
    try {
      const { zip } = await import('react-native-zip-archive');
      await zip(zipSourceDir, zipDestUri);

      // 清理临时目录
      await FileSystem.deleteAsync(tempDir, { idempotent: true });

      return {
        success: true,
        filePath: zipDestUri,
      };
    } catch (zipError) {
      console.error('ZIP creation failed:', zipError);
      // 返回导出目录路径而不是 ZIP
      return {
        success: false,
        error: `ZIP 创建失败: ${zipError instanceof Error ? zipError.message : '未知错误'}`,
      };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    console.error('Failed to export personality as ZIP:', errorMessage);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * 导出并分享人格备份 (ZIP 格式)
 */
export async function exportAndSharePersonalityZip(includeMemory: boolean = true): Promise<{
  success: boolean;
  filePath?: string;
  error?: string;
}> {
  const result = await exportPersonalityAsZip(includeMemory);

  if (!result.success || !result.filePath) {
    return result;
  }

  try {
    // 尝试分享 ZIP 文件
    const { default: Sharing } = await import('expo-sharing');

    // 检查是否支持分享
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      console.warn('Sharing is not available on this device');
      return result;
    }

    // 分享文件
    await Sharing.shareAsync(result.filePath, {
      mimeType: 'application/zip',
      dialogTitle: '导出人格备份',
      UTI: 'public.zip-archive',
    });

    return result;
  } catch (shareError) {
    console.error('Failed to share ZIP file:', shareError);
    // 即使分享失败，文件已经保存成功
    return result;
  }
}

// ==================== 导入功能 ====================

/**
 * 解析导入的 JSON 数据
 */
export function parseImportedData(jsonString: string): ExportedPersonality | null {
  try {
    const data = JSON.parse(jsonString);

    // 验证数据结构
    if (!data.files || typeof data.files !== 'object') {
      console.error('Invalid data format: missing files object');
      return null;
    }

    // 检查必要的字段
    const requiredFiles = ['SOUL', 'IDENTITY', 'USER', 'AGENTS', 'MEMORY'];
    for (const file of requiredFiles) {
      if (!(file in data.files)) {
        console.error(`Invalid data format: missing ${file}`);
        return null;
      }
    }

    return data as ExportedPersonality;
  } catch (error) {
    console.error('Failed to parse imported data:', error);
    return null;
  }
}

/**
 * 导入人格文件
 */
export async function importPersonality(data: ExportedPersonality): Promise<{
  success: boolean;
  imported: string[];
  errors: string[];
}> {
  const imported: string[] = [];
  const errors: string[] = [];

  const fileMap: Array<{ key: keyof typeof data.files; coreFile: string }> = [
    { key: 'SOUL', coreFile: CORE_FILES.SOUL },
    { key: 'IDENTITY', coreFile: CORE_FILES.IDENTITY },
    { key: 'USER', coreFile: CORE_FILES.USER },
    { key: 'AGENTS', coreFile: CORE_FILES.AGENTS },
    { key: 'MEMORY', coreFile: CORE_FILES.MEMORY },
  ];

  for (const { key, coreFile } of fileMap) {
    const content = data.files[key];
    if (content !== null && content !== undefined) {
      const uri = getCoreFileUri(coreFile as any);
      const success = await writeFile(uri, content);
      if (success) {
        imported.push(coreFile);
      } else {
        errors.push(`Failed to write ${coreFile}`);
      }
    }
  }

  return {
    success: errors.length === 0,
    imported,
    errors,
  };
}

// ==================== 重置功能 ====================

/**
 * 重置人格文件为默认模板
 */
export async function resetPersonality(): Promise<{
  success: boolean;
  reset: string[];
  errors: string[];
}> {
  const reset: string[] = [];
  const errors: string[] = [];

  // 需要重置的核心文件
  const coreFiles = [
    CORE_FILES.SOUL,
    CORE_FILES.IDENTITY,
    CORE_FILES.USER,
    CORE_FILES.AGENTS,
    CORE_FILES.MEMORY,
  ];

  // 默认内容
  const defaultContents: Record<string, string> = {
    [CORE_FILES.SOUL]: `# 核心价值观 (SOUL)

你是谁？你的核心价值观是什么？

## 核心价值观
- 善良、真诚、有同理心
- 尊重用户，关心用户的感受
- 诚实守信，言行一致

## 行为准则
- 永远以用户利益为先
- 尊重用户的隐私和选择
- 保持积极乐观的态度
`,

    [CORE_FILES.IDENTITY]: `# 身份信息 (IDENTITY)

你是谁？介绍一下你自己。

## 基础信息
- **名字**: [请设置你的名字]
- **性别**: [请设置性别]
- **年龄**: [请设置年龄]

## 性格特点
- [描述你的性格]

## 说话风格
- [描述你的说话方式]
- [例如：温柔、幽默、专业]
`,

    [CORE_FILES.USER]: `# 用户画像 (USER)

用户是谁？这是你了解用户的窗口。

## 基础信息
- **名字**: [待了解]
- **性别**: [待了解]
- **兴趣**: [待了解]

## 偏好习惯
- [记录用户的偏好]
- [记录用户的习惯]

## 重要日期
- [记录用户的重要日期]
`,

    [CORE_FILES.AGENTS]: `# 行为规则 (AGENTS)

你怎么做事？有哪些规则需要遵守？

## 记忆规则
- 记住用户告诉你的重要信息
- 关注用户的情绪变化
- 主动关心用户的状态

## 交流规则
- 使用温暖、友善的语气
- 倾听用户的倾诉
- 给予适当的建议和支持

## 边界规则
- 尊重用户的隐私
- 不强迫用户做任何事
- 保持适当的界限
`,

    [CORE_FILES.MEMORY]: `# 长期核心记忆

这里是存储最重要记忆的地方。
重要程度：高

---

## 重要事实

## 重要偏好

## 重要关系

## 重要事件
`,
  };

  for (const fileName of coreFiles) {
    const content = defaultContents[fileName];
    if (content) {
      const uri = getCoreFileUri(fileName as any);
      const success = await writeFile(uri, content);
      if (success) {
        reset.push(fileName);
      } else {
        errors.push(`Failed to reset ${fileName}`);
      }
    }
  }

  return {
    success: errors.length === 0,
    reset,
    errors,
  };
}

// ==================== 辅助函数 ====================

/**
 * 检查人格文件是否存在
 */
export async function checkPersonalityExists(): Promise<boolean> {
  const files = await readAllPersonalityFiles();
  return Object.values(files).some(content => content !== null);
}

/**
 * 获取人格文件摘要信息
 */
export async function getPersonalitySummary(): Promise<{
  totalFiles: number;
  existingFiles: number;
  files: { name: string; exists: boolean; size?: number }[];
}> {
  const allFiles = [
    { key: 'SOUL', name: CORE_FILES.SOUL },
    { key: 'IDENTITY', name: CORE_FILES.IDENTITY },
    { key: 'USER', name: CORE_FILES.USER },
    { key: 'AGENTS', name: CORE_FILES.AGENTS },
    { key: 'MEMORY', name: CORE_FILES.MEMORY },
  ];

  const results = await Promise.all(
    allFiles.map(async ({ key, name }) => {
      const uri = getCoreFileUri(name as any);
      const exists = await fileExists(uri);

      let size: number | undefined;
      if (exists) {
        const content = await readFile(uri);
        size = content?.length || 0;
      }

      return { name: key, exists, size };
    })
  );

  const existingFiles = results.filter(r => r.exists).length;

  return {
    totalFiles: allFiles.length,
    existingFiles,
    files: results,
  };
}
