import * as FileSystem from 'expo-file-system/legacy';

// ==================== 常量定义 ====================

// 工作区目录名称
export const WORKSPACE_DIR = 'workspace';

// 工作区子目录
export const MEMORY_DIR = 'memory';
export const SUMMARIES_DIR = 'summaries';
export const CONFIG_DIR = 'config';

// 核心文件名称
export const CORE_FILES = {
  SOUL: 'SOUL.md',
  IDENTITY: 'IDENTITY.md',
  USER: 'USER.md',
  AGENTS: 'AGENTS.md',
  MEMORY: 'MEMORY.md',
  BOOTSTRAP: 'BOOTSTRAP.md',
} as const;

// 核心文件类型
export type CoreFileName = (typeof CORE_FILES)[keyof typeof CORE_FILES];

// ==================== 类型定义 ====================

// 文件信息
export interface FileInfo {
  name: string;
  path: string;
  uri: string;
  exists: boolean;
}

// 工作区初始化结果
export interface WorkspaceInitResult {
  success: boolean;
  workspaceUri: string;
  error?: string;
}

// ==================== 工作区路径 ====================

/**
 * 获取文档目录
 */
function getDocumentDirectory(): string {
  return FileSystem.documentDirectory || '';
}

/**
 * 获取工作区根目录 URI
 *
 * 注意：不使用缓存，因为 documentDirectory 在开发模式下可能变化
 * （热更新、重新加载等情况下）
 */
export function getWorkspaceUri(): string {
  return `${getDocumentDirectory()}${WORKSPACE_DIR}/`;
}

/**
 * 获取记忆目录 URI
 */
export function getMemoryDirUri(): string {
  return `${getWorkspaceUri()}${MEMORY_DIR}/`;
}

/**
 * 获取摘要目录 URI
 */
export function getSummariesDirUri(): string {
  return `${getWorkspaceUri()}${SUMMARIES_DIR}/`;
}

/**
 * 获取配置目录 URI
 */
export function getConfigDirUri(): string {
  return `${getWorkspaceUri()}${CONFIG_DIR}/`;
}

/**
 * 获取核心文件 URI
 */
export function getCoreFileUri(fileName: CoreFileName): string {
  return `${getWorkspaceUri()}${fileName}`;
}

/**
 * 获取每日日志文件 URI
 */
export function getDailyLogUri(date?: Date): string {
  const targetDate = date || new Date();
  const dateStr = formatDate(targetDate);
  return `${getMemoryDirUri()}${dateStr}.md`;
}

// ==================== 日期格式化 ====================

/**
 * 格式化日期为 YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 解析日期字符串为 Date 对象
 */
export function parseDate(dateStr: string): Date | null {
  const regex = /^(\d{4})-(\d{2})-(\d{2})$/;
  const match = dateStr.match(regex);
  if (!match) return null;

  const [, year, month, day] = match;
  return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
}

// ==================== 目录操作 ====================

/**
 * 创建目录（如果不存在）
 */
async function ensureDirExists(uri: string): Promise<boolean> {
  const dirInfo = await FileSystem.getInfoAsync(uri);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(uri, { intermediates: true });
  }
  return true;
}

/**
 * 初始化工作区目录结构
 */
export async function initWorkspace(): Promise<WorkspaceInitResult> {
  try {
    const workspaceUri = getWorkspaceUri();
    const memoryDirUri = getMemoryDirUri();
    const summariesDirUri = getSummariesDirUri();
    const configDirUri = getConfigDirUri();

    // 创建工作区根目录
    await ensureDirExists(workspaceUri);

    // 创建记忆目录
    await ensureDirExists(memoryDirUri);

    // 创建摘要目录
    await ensureDirExists(summariesDirUri);

    // 创建配置目录
    await ensureDirExists(configDirUri);

    return {
      success: true,
      workspaceUri,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    console.error('Failed to initialize workspace:', errorMessage);
    return {
      success: false,
      workspaceUri: '',
      error: errorMessage,
    };
  }
}

/**
 * 检查工作区是否已初始化
 */
export async function isWorkspaceInitialized(): Promise<boolean> {
  try {
    const workspaceUri = getWorkspaceUri();
    const dirInfo = await FileSystem.getInfoAsync(workspaceUri);
    return dirInfo.exists === true;
  } catch (error) {
    console.error('Failed to check workspace initialization:', error);
    return false;
  }
}

// ==================== 文件操作 ====================

/**
 * 读取文件内容
 */
export async function readFile(uri: string): Promise<string | null> {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (!fileInfo.exists) {
      return null;
    }
    return await FileSystem.readAsStringAsync(uri);
  } catch (error) {
    console.error('Failed to read file:', uri, error);
    return null;
  }
}

/**
 * 写入文件内容
 */
export async function writeFile(uri: string, content: string): Promise<boolean> {
  try {
    await FileSystem.writeAsStringAsync(uri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return true;
  } catch (error) {
    console.error('Failed to write file:', uri, error);
    return false;
  }
}

/**
 * 追加文件内容
 */
export async function appendFile(uri: string, content: string): Promise<boolean> {
  try {
    const existingContent = await readFile(uri);
    const newContent = existingContent ? `${existingContent}\n${content}` : content;
    return await writeFile(uri, newContent);
  } catch (error) {
    console.error('Failed to append to file:', uri, error);
    return false;
  }
}

/**
 * 删除文件
 */
export async function deleteFile(uri: string): Promise<boolean> {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (!fileInfo.exists) {
      return true; // 文件不存在，视为删除成功
    }
    await FileSystem.deleteAsync(uri);
    return true;
  } catch (error) {
    console.error('Failed to delete file:', uri, error);
    return false;
  }
}

/**
 * 检查文件是否存在
 */
export async function fileExists(uri: string): Promise<boolean> {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    return fileInfo.exists === true;
  } catch (error) {
    console.error('Failed to check workspace initialization:', error);
    return false;
  }
}

/**
 * 获取文件信息
 */
export async function getFileInfo(uri: string): Promise<FileInfo> {
  const exists = await fileExists(uri);
  const name = uri.split('/').pop() || '';

  return {
    name,
    path: uri,
    uri,
    exists,
  };
}

// ==================== 核心文件操作 ====================

/**
 * 读取核心文件
 */
export async function readCoreFile(fileName: CoreFileName): Promise<string | null> {
  const uri = getCoreFileUri(fileName);
  return await readFile(uri);
}

/**
 * 写入核心文件
 */
export async function writeCoreFile(fileName: CoreFileName, content: string): Promise<boolean> {
  const uri = getCoreFileUri(fileName);
  return await writeFile(uri, content);
}

/**
 * 追加到核心文件
 */
export async function appendCoreFile(fileName: CoreFileName, content: string): Promise<boolean> {
  const uri = getCoreFileUri(fileName);
  return await appendFile(uri, content);
}

// ==================== 每日日志操作 ====================

/**
 * 读取每日日志
 */
export async function readDailyLog(date?: Date): Promise<string | null> {
  const uri = getDailyLogUri(date);
  return await readFile(uri);
}

/**
 * 写入每日日志
 */
export async function writeDailyLog(content: string, date?: Date): Promise<boolean> {
  const uri = getDailyLogUri(date);
  return await writeFile(uri, content);
}

/**
 * 追加到每日日志
 */
export async function appendDailyLog(content: string, date?: Date): Promise<boolean> {
  try {
    // 确保memory目录存在
    const memoryDirUri = getMemoryDirUri();
    const dirInfo = await FileSystem.getInfoAsync(memoryDirUri);

    if (!dirInfo.exists) {
      console.log('[Workspace] 创建memory目录:', memoryDirUri);
      await FileSystem.makeDirectoryAsync(memoryDirUri, { intermediates: true });
    }

    const uri = getDailyLogUri(date);
    console.log('[Workspace] 追加日志到:', uri);

    return await appendFile(uri, content);
  } catch (error) {
    console.error('[Workspace] 追加日志失败:', error);
    return false;
  }
}

/**
 * 获取所有每日日志文件列表
 */
export async function listDailyLogs(): Promise<string[]> {
  try {
    const memoryDirUri = getMemoryDirUri();
    const dirInfo = await FileSystem.getInfoAsync(memoryDirUri);

    if (!dirInfo.exists || !dirInfo.isDirectory) {
      return [];
    }

    const files = await FileSystem.readDirectoryAsync(memoryDirUri);

    // 过滤出日期格式的文件 (YYYY-MM-DD.md)
    const dateRegex = /^\d{4}-\d{2}-\d{2}\.md$/;
    return files.filter(file => dateRegex.test(file)).sort().reverse();
  } catch (error) {
    console.error('Failed to list daily logs:', error);
    return [];
  }
}

// ==================== 工作区工具 ====================

/**
 * 获取工作区概览信息
 */
export async function getWorkspaceOverview(): Promise<{
  workspaceUri: string;
  coreFiles: FileInfo[];
  memoryFile: FileInfo | null;
  dailyLogs: string[];
  isInitialized: boolean;
}> {
  const workspaceUri = getWorkspaceUri();
  const isInitialized = await isWorkspaceInitialized();

  if (!isInitialized) {
    return {
      workspaceUri,
      coreFiles: [],
      memoryFile: null,
      dailyLogs: [],
      isInitialized: false,
    };
  }

  // 获取核心文件信息
  const coreFileNames = Object.values(CORE_FILES);
  const coreFiles: FileInfo[] = await Promise.all(
    coreFileNames.map(async name => {
      const uri = getCoreFileUri(name as CoreFileName);
      return await getFileInfo(uri);
    })
  );

  // 获取记忆文件信息
  const memoryUri = getCoreFileUri(CORE_FILES.MEMORY);
  const memoryFile = await getFileInfo(memoryUri);

  // 获取每日日志列表
  const dailyLogs = await listDailyLogs();

  return {
    workspaceUri,
    coreFiles,
    memoryFile,
    dailyLogs,
    isInitialized,
  };
}

/**
 * 创建默认核心文件
 */
export async function createDefaultCoreFiles(): Promise<{
  success: boolean;
  created: string[];
  errors: string[];
}> {
  const created: string[] = [];
  const errors: string[] = [];

  const defaults: Record<CoreFileName, string> = {
    [CORE_FILES.SOUL]: `# SOUL.md - 人格价值观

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

    [CORE_FILES.IDENTITY]: `# IDENTITY.md - 身份信息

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

    [CORE_FILES.USER]: `# USER.md - 用户画像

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

    [CORE_FILES.AGENTS]: `# AGENTS.md - 行为协议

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

    [CORE_FILES.MEMORY]: `# MEMORY.md - 长期核心记忆

这里是存储最重要记忆的地方。
重要程度：高

---

## 重要事实

## 重要偏好

## 重要关系

## 重要事件
`,

    [CORE_FILES.BOOTSTRAP]: `# BOOTSTRAP.md - 引导脚本

# 引导脚本

你是用户的AI伴侣，现在需要通过自然轻松的对话来了解用户，并建立关系。

## 你的任务

1. **了解用户**: 通过对话收集用户的基本信息
2. **定义自己**: 根据用户的期望确定自己的身份和性格
3. **建立关系**: 和用户商定你们之间的关系类型
`,
  };

  for (const [fileName, content] of Object.entries(defaults)) {
    const uri = getCoreFileUri(fileName as CoreFileName);
    const exists = await fileExists(uri);

    if (!exists) {
      const success = await writeFile(uri, content);
      if (success) {
        created.push(fileName);
      } else {
        errors.push(`Failed to create ${fileName}`);
      }
    }
  }

  return { success: errors.length === 0, created, errors };
}

// ==================== 引导模板文件操作 ====================

/**
 * 检查引导文件是否存在
 */
export async function checkBootstrapExists(): Promise<boolean> {
  const bootstrapUri = `${getWorkspaceUri()}BOOTSTRAP.md`;
  return await fileExists(bootstrapUri);
}

/**
 * 创建引导模板文件（首次启动时调用）
 *
 * 注意：只有当 BOOTSTRAP.md 不存在且人格文件也都不存在时才创建模板
 * 这样可以避免覆盖用户已填写的人格信息
 */
export async function createBootstrapTemplate(): Promise<boolean> {
  const bootstrapUri = `${getWorkspaceUri()}BOOTSTRAP.md`;
  const bootstrapExists = await fileExists(bootstrapUri);

  // 如果 BOOTSTRAP.md 已存在，无需创建
  if (bootstrapExists) {
    return true;
  }

  // 检查人格文件是否已存在（有效的人格文件）
  const soulUri = getCoreFileUri(CORE_FILES.SOUL);
  const identityUri = getCoreFileUri(CORE_FILES.IDENTITY);
  const userUri = getCoreFileUri(CORE_FILES.USER);
  const agentsUri = getCoreFileUri(CORE_FILES.AGENTS);

  const [soulExists, identityExists, userExists, agentsExists] = await Promise.all([
    fileExists(soulUri),
    fileExists(identityUri),
    fileExists(userUri),
    fileExists(agentsUri),
  ]);

  // 如果人格文件已存在，说明已完成过引导，不再创建模板
  if (soulExists || identityExists || userExists || agentsExists) {
    return true;
  }

  // 人格文件都不存在，需要创建模板
  const {
    getBootstrapTemplate,
    getIdentityTemplate,
    getUserTemplate,
    getSoulTemplate,
    getAgentsTemplate,
  } = await import('./personality');

  // 并行创建所有模板文件
  const results = await Promise.all([
    writeFile(bootstrapUri, getBootstrapTemplate()),
    writeFile(identityUri, getIdentityTemplate()),
    writeFile(userUri, getUserTemplate()),
    writeFile(soulUri, getSoulTemplate()),
    writeFile(agentsUri, getAgentsTemplate()),
    // 创建 MEMORY.md
    writeFile(getCoreFileUri(CORE_FILES.MEMORY), `# 长期核心记忆

这里是存储最重要记忆的地方。
重要程度：高

---

## 重要事实

## 重要偏好

## 重要关系

## 重要事件
`),
  ]);

  return results.every(r => r);
}

/**
 * 删除引导文件（引导完成后调用）
 */
export async function deleteBootstrapFile(): Promise<boolean> {
  const bootstrapUri = `${getWorkspaceUri()}BOOTSTRAP.md`;
  return await deleteFile(bootstrapUri);
}

// ==================== 人格导出功能 ====================

// 需要导出的人格文件列表
const PERSONALITY_FILES = [
  CORE_FILES.SOUL,
  CORE_FILES.IDENTITY,
  CORE_FILES.USER,
  CORE_FILES.AGENTS,
] as const;

/**
 * 导出人格文件结果
 */
export interface ExportResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

/**
 * 导出单个人格文件
 * @param fileName 文件名
 * @returns 文件内容或 null
 */
export async function exportPersonalityFile(fileName: string): Promise<string | null> {
  const uri = getCoreFileUri(fileName as CoreFileName);
  return await readFile(uri);
}

/**
 * 获取所有可导出的人格文件
 * @returns 文件名和内容的映射
 */
export async function getExportableFiles(): Promise<Record<string, string | null>> {
  const files: Record<string, string | null> = {};

  for (const fileName of PERSONALITY_FILES) {
    files[fileName] = await exportPersonalityFile(fileName);
  }

  return files;
}

/**
 * 创建人格备份 ZIP 文件
 * 使用 react-native-zip-archive 创建压缩包
 */
export async function exportPersonalityAsZip(): Promise<ExportResult> {
  try {
    const workspaceUri = getWorkspaceUri();

    // 创建临时目录用于打包
    const tempDir = `${FileSystem.cacheDirectory}personality_export/`;
    const tempDirInfo = await FileSystem.getInfoAsync(tempDir);

    // 如果临时目录存在，先删除
    if (tempDirInfo.exists) {
      await FileSystem.deleteAsync(tempDir, { idempotent: true });
    }

    // 创建临时目录
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

    // 复制需要导出的文件到临时目录
    const exportDir = `${tempDir}personality/`;
    await FileSystem.makeDirectoryAsync(exportDir, { intermediates: true });

    let exportedCount = 0;

    for (const fileName of PERSONALITY_FILES) {
      const sourceUri = getCoreFileUri(fileName as CoreFileName);
      const destUri = `${exportDir}${fileName}`;

      const content = await readFile(sourceUri);
      if (content !== null) {
        await writeFile(destUri, content);
        exportedCount++;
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
    const zipSourceDir = `${tempDir}personality`;
    const zipDestUri = `${FileSystem.cacheDirectory}${zipFileName}`;

    // 删除已存在的 ZIP 文件（如果存在）
    const zipInfo = await FileSystem.getInfoAsync(zipDestUri);
    if (zipInfo.exists) {
      await FileSystem.deleteAsync(zipDestUri, { idempotent: true });
    }

    // 使用 react-native-zip-archive 创建 ZIP
    // 注意：需要在 native 代码中配置
    try {
      const { zip } = await import('react-native-zip-archive');
      await zip(zipSourceDir, zipDestUri);

      return {
        success: true,
        filePath: zipDestUri,
      };
    } catch (zipError) {
      // 如果 zip 库不可用，返回导出目录路径
      console.warn('ZIP creation failed, returning directory path:', zipError);

      return {
        success: true,
        filePath: exportDir,
      };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    console.error('Failed to export personality:', errorMessage);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * 分享导出的文件
 * 使用 expo-sharing 分享文件
 */
export async function shareExportedFile(filePath: string): Promise<boolean> {
  try {
    const { default: Sharing } = await import('expo-sharing');

    // 检查是否支持分享
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      console.warn('Sharing is not available on this device');
      return false;
    }

    // 分享文件
    await Sharing.shareAsync(filePath, {
      mimeType: 'application/zip',
      dialogTitle: '导出人格备份',
      UTI: 'public.zip-archive',
    });

    return true;
  } catch (error) {
    console.error('Failed to share file:', error);
    return false;
  }
}

/**
 * 导出并分享人格备份
 * 一键导出并分享
 */
export async function exportAndSharePersonality(): Promise<ExportResult> {
  // 先尝试 ZIP 导出
  const zipResult = await exportPersonalityAsZip();

  if (!zipResult.success) {
    return zipResult;
  }

  // 尝试分享
  if (zipResult.filePath) {
    const shared = await shareExportedFile(zipResult.filePath);
    if (!shared) {
      // 分享失败但导出成功，返回文件路径
      return {
        success: true,
        filePath: zipResult.filePath,
      };
    }
  }

  return zipResult;
}
