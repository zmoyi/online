/**
 * AI 工具系统
 *
 * 提供统一的工具定义和执行器
 * 支持文件读写操作、记忆搜索、人格获取等
 */

import { tool } from 'ai';
import { z } from 'zod/v4';
import {
  getWorkspaceUri,
  getCoreFileUri,
  CORE_FILES,
  type CoreFileName,
} from '../workspace';
import { readFile, writeFile, appendFile } from '../workspace';
import { searchMemories, getAllMemories, type MemoryItem } from '../memory';
import { getCurrentSession, getShareMemorySetting, getSharePersonalitySetting } from '../session';

// ==================== 工具执行器 ====================

/**
 * 执行读取文件操作
 */
export async function executeReadFile(args: Record<string, unknown>): Promise<unknown> {
  const path = args.path as string;

  // 参数验证
  if (!path || typeof path !== 'string') {
    console.log('[Tool] readFile: path 参数缺失或无效');
    return { success: false, error: '缺少 path 参数', content: '' };
  }

  console.log('[Tool] readFile:', path);
  try {
    let uri: string;

    // 判断是否是核心文件
    const coreFileNames = Object.values(CORE_FILES);
    if (coreFileNames.includes(path as CoreFileName)) {
      uri = getCoreFileUri(path as CoreFileName);
    }
    // 判断是否是日期格式的文件
    else if (/^\d{4}-\d{2}-\d{2}\.md$/.test(path)) {
      uri = `${getWorkspaceUri()}memory/${path}`;
    }
    // 相对路径
    else if (!path.startsWith('/') && !path.includes(':')) {
      uri = `${getWorkspaceUri()}${path}`;
    }
    // 绝对路径
    else {
      uri = path;
    }

    const content = await readFile(uri);
    if (content === null) {
      return { success: false, error: `文件不存在: ${path}`, content: '' };
    }
    return { success: true, path, content };
  } catch (error) {
    console.error('[Tool] readFile error:', error);
    return { success: false, error: `读取失败: ${error instanceof Error ? error.message : '未知错误'}`, content: '' };
  }
}

/**
 * 执行写入文件操作
 */
export async function executeWriteFile(args: Record<string, unknown>): Promise<unknown> {
  const path = args.path as string;
  const content = args.content as string;

  // 参数验证
  if (!path || typeof path !== 'string') {
    console.log('[Tool] writeFile: path 参数缺失或无效');
    return { success: false, error: '缺少 path 参数' };
  }
  if (content === undefined || content === null) {
    console.log('[Tool] writeFile: content 参数缺失或无效');
    return { success: false, error: '缺少 content 参数' };
  }

  console.log('[Tool] writeFile:', path);
  try {
    let uri: string;

    // 判断是否是核心文件
    const coreFileNames = Object.values(CORE_FILES);
    if (coreFileNames.includes(path as CoreFileName)) {
      uri = getCoreFileUri(path as CoreFileName);
    }
    // 判断是否是日期格式的文件
    else if (/^\d{4}-\d{2}-\d{2}\.md$/.test(path)) {
      uri = `${getWorkspaceUri()}memory/${path}`;
    }
    // 相对路径
    else if (!path.startsWith('/') && !path.includes(':')) {
      uri = `${getWorkspaceUri()}${path}`;
    }
    // 绝对路径
    else {
      uri = path;
    }

    const success = await writeFile(uri, content);
    if (!success) {
      return { success: false, error: `写入失败: ${path}` };
    }
    return { success: true, path, message: `成功写入文件: ${path}` };
  } catch (error) {
    console.error('[Tool] writeFile error:', error);
    return { success: false, error: `写入失败: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

/**
 * 执行追加文件操作
 */
export async function executeAppendFile(args: Record<string, unknown>): Promise<unknown> {
  const path = args.path as string;
  const content = args.content as string;

  // 参数验证
  if (!path || typeof path !== 'string') {
    console.log('[Tool] appendFile: path 参数缺失或无效');
    return { success: false, error: '缺少 path 参数' };
  }
  if (content === undefined || content === null) {
    console.log('[Tool] appendFile: content 参数缺失或无效');
    return { success: false, error: '缺少 content 参数' };
  }

  console.log('[Tool] appendFile:', path);
  try {
    let uri: string;

    // 判断是否是核心文件
    const coreFileNames = Object.values(CORE_FILES);
    if (coreFileNames.includes(path as CoreFileName)) {
      uri = getCoreFileUri(path as CoreFileName);
    }
    // 判断是否是日期格式的文件
    else if (/^\d{4}-\d{2}-\d{2}\.md$/.test(path)) {
      uri = `${getWorkspaceUri()}memory/${path}`;
    }
    // 相对路径
    else if (!path.startsWith('/') && !path.includes(':')) {
      uri = `${getWorkspaceUri()}${path}`;
    }
    // 绝对路径
    else {
      uri = path;
    }

    const success = await appendFile(uri, content);
    if (!success) {
      return { success: false, error: `追加失败: ${path}` };
    }
    return { success: true, path, message: `成功追加内容到: ${path}` };
  } catch (error) {
    console.error('[Tool] appendFile error:', error);
    return { success: false, error: `追加失败: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

// ==================== 记忆搜索工具 ====================

/**
 * 执行记忆搜索操作
 */
export async function executeMemorySearch(args: Record<string, unknown>): Promise<unknown> {
  const query = args.query as string;

  // 参数验证
  if (!query || typeof query !== 'string') {
    console.log('[Tool] memory_search: query 参数缺失或无效');
    return { success: false, error: '缺少 query 参数', results: [] };
  }

  console.log('[Tool] memory_search:', query);

  // 检查当前会话是否共享记忆
  const shareMemory = getShareMemorySetting();
  if (!shareMemory) {
    console.log('[Tool] memory_search: 当前会话不共享记忆');
    return {
      success: true,
      query,
      results: [],
      message: '当前会话不共享记忆，无法搜索',
    };
  }

  try {
    const results = await searchMemories(query);

    // 格式化返回结果
    const formattedResults = results.map((item: MemoryItem) => ({
      type: item.type,
      content: item.content,
      importance: item.importance,
      createdAt: item.createdAt,
      source: item.source,
    }));

    console.log('[Tool] memory_search 结果:', formattedResults.length, '条');
    return {
      success: true,
      query,
      count: formattedResults.length,
      results: formattedResults,
    };
  } catch (error) {
    console.error('[Tool] memory_search error:', error);
    return {
      success: false,
      error: `搜索失败: ${error instanceof Error ? error.message : '未知错误'}`,
      results: [],
    };
  }
}

/**
 * 执行获取记忆操作
 */
export async function executeMemoryGet(args: Record<string, unknown>): Promise<unknown> {
  const limit = args.limit as number | undefined;

  console.log('[Tool] memory_get:', { limit });

  // 检查当前会话是否共享记忆
  const shareMemory = getShareMemorySetting();
  if (!shareMemory) {
    console.log('[Tool] memory_get: 当前会话不共享记忆');
    return {
      success: true,
      memories: [],
      message: '当前会话不共享记忆，无法获取',
    };
  }

  try {
    const memories = await getAllMemories();
    const limitedMemories = limit ? memories.slice(0, limit) : memories;

    // 格式化返回结果
    const formattedMemories = limitedMemories.map((item: MemoryItem) => ({
      type: item.type,
      content: item.content,
      importance: item.importance,
      createdAt: item.createdAt,
      source: item.source,
    }));

    console.log('[Tool] memory_get 结果:', formattedMemories.length, '条');
    return {
      success: true,
      total: memories.length,
      count: formattedMemories.length,
      memories: formattedMemories,
    };
  } catch (error) {
    console.error('[Tool] memory_get error:', error);
    return {
      success: false,
      error: `获取失败: ${error instanceof Error ? error.message : '未知错误'}`,
      memories: [],
    };
  }
}

/**
 * 执行写入记忆操作
 */
export async function executeMemoryWrite(args: Record<string, unknown>): Promise<unknown> {
  const content = args.content as string;
  const type = args.type as 'fact' | 'preference' | 'event' | 'relationship' | undefined;
  const importance = args.importance as number | undefined;

  // 参数验证
  if (!content || typeof content !== 'string') {
    console.log('[Tool] memory_write: content 参数缺失或无效');
    return { success: false, error: '缺少 content 参数' };
  }

  console.log('[Tool] memory_write:', { content: content.substring(0, 50), type, importance });

  // 检查当前会话是否共享记忆
  const shareMemory = getShareMemorySetting();
  if (!shareMemory) {
    console.log('[Tool] memory_write: 当前会话不共享记忆');
    return {
      success: false,
      error: '当前会话不共享记忆，无法写入',
    };
  }

  try {
    // 使用现有的 saveToMemory 函数
    const { saveToMemory } = await import('../memory');

    const memoryItem: MemoryItem = {
      type: type || 'fact',
      content,
      importance: Math.min(1, Math.max(0, importance ?? 0.5)),
      createdAt: new Date().toISOString().split('T')[0],
      source: 'AI对话中保存',
    };

    const success = await saveToMemory(memoryItem);

    if (success) {
      console.log('[Tool] memory_write 成功');
      return {
        success: true,
        message: '记忆已保存',
        memory: memoryItem,
      };
    } else {
      return {
        success: false,
        error: '保存记忆失败',
      };
    }
  } catch (error) {
    console.error('[Tool] memory_write error:', error);
    return {
      success: false,
      error: `写入失败: ${error instanceof Error ? error.message : '未知错误'}`,
    };
  }
}

// ==================== 人格获取工具 ====================

/**
 * 执行获取人格信息操作
 */
export async function executeGetPersonality(args: Record<string, unknown>): Promise<unknown> {
  const file = args.file as string | undefined;

  console.log('[Tool] get_personality:', { file });

  // 检查当前会话是否共享人格
  const sharePersonality = getSharePersonalitySetting();
  if (!sharePersonality) {
    console.log('[Tool] get_personality: 当前会话不共享人格');
    return {
      success: true,
      personality: {},
      message: '当前会话不共享人格设置',
    };
  }

  try {
    // 支持的人格文件
    const validFiles = ['SOUL', 'IDENTITY', 'USER', 'AGENTS'];

    // 如果指定了文件
    if (file) {
      const upperFile = file.toUpperCase();
      if (!validFiles.includes(upperFile)) {
        return {
          success: false,
          error: `无效的人格文件: ${file}，支持的选项: ${validFiles.join(', ')}`,
        };
      }

      const coreFile = CORE_FILES[upperFile as keyof typeof CORE_FILES];
      const content = await readFile(getCoreFileUri(coreFile));

      if (content === null) {
        return {
          success: false,
          error: `人格文件不存在: ${file}`,
        };
      }

      console.log('[Tool] get_personality 文件:', file);
      return {
        success: true,
        file: file,
        content,
      };
    }

    // 获取所有人格文件
    const personality: Record<string, string | null> = {};

    for (const validFile of validFiles) {
      const coreFile = CORE_FILES[validFile as keyof typeof CORE_FILES];
      const content = await readFile(getCoreFileUri(coreFile));
      personality[validFile] = content;
    }

    console.log('[Tool] get_personality 全部人格文件');
    return {
      success: true,
      personality,
    };
  } catch (error) {
    console.error('[Tool] get_personality error:', error);
    return {
      success: false,
      error: `获取失败: ${error instanceof Error ? error.message : '未知错误'}`,
    };
  }
}

// ==================== 工具定义 ====================

/**
 * 工具执行器映射
 */
export const toolExecutors: Record<string, (args: Record<string, unknown>) => Promise<unknown>> = {
  readFile: executeReadFile,
  writeFile: executeWriteFile,
  appendFile: executeAppendFile,
  memory_search: executeMemorySearch,
  memory_get: executeMemoryGet,
  memory_write: executeMemoryWrite,
  get_personality: executeGetPersonality,
};

/**
 * 使用 AI SDK tool() 格式创建工具定义
 * 使用 Zod schema 进行类型定义和验证
 */
export function createTools() {
  return {
    readFile: tool({
      description: '读取工作区文件的内容。用于获取人格文件、记忆文件或配置文件的当前内容。',
      inputSchema: z.object({
        path: z.string().describe('文件路径，可以是核心文件名如 SOUL.md, IDENTITY.md, USER.md, AGENTS.md, MEMORY.md，或日期格式 YYYY-MM-DD.md'),
      }),
      execute: async ({ path }) => {
        console.log('[Tool] readFile (tool):', path);
        const result = await executeReadFile({ path });
        return result;
      },
    }),
    writeFile: tool({
      description: '写入或覆盖工作区文件的内容。用于更新人格文件、记忆文件或配置文件。',
      inputSchema: z.object({
        path: z.string().describe('文件路径，可以是核心文件名如 SOUL.md, IDENTITY.md, USER.md, AGENTS.md, MEMORY.md，或日期格式 YYYY-MM-DD.md'),
        content: z.string().describe('要写入的文件内容'),
      }),
      execute: async ({ path, content }) => {
        console.log('[Tool] writeFile (tool):', path);
        const result = await executeWriteFile({ path, content });
        return result;
      },
    }),
    appendFile: tool({
      description: '追加内容到工作区文件的末尾。用于向记忆文件或日志文件添加新内容，不会覆盖原有内容。',
      inputSchema: z.object({
        path: z.string().describe('文件路径，可以是核心文件名如 SOUL.md, IDENTITY.md, USER.md, AGENTS.md, MEMORY.md，或日期格式 YYYY-MM-DD.md'),
        content: z.string().describe('要追加的内容'),
      }),
      execute: async ({ path, content }) => {
        console.log('[Tool] appendFile (tool):', path);
        const result = await executeAppendFile({ path, content });
        return result;
      },
    }),
    memory_search: tool({
      description: '搜索长期记忆。根据关键词搜索用户的重要事实、偏好、事件和关系记忆。',
      inputSchema: z.object({
        query: z.string().describe('搜索关键词，用于在记忆中查找相关内容'),
      }),
      execute: async ({ query }) => {
        console.log('[Tool] memory_search (tool):', query);
        const result = await executeMemorySearch({ query });
        return result;
      },
    }),
    memory_get: tool({
      description: '获取长期记忆列表。返回所有已保存的重要记忆（事实、偏好、事件、关系）。',
      inputSchema: z.object({
        limit: z.number().optional().describe('返回记忆数量限制，默认为全部'),
      }),
      execute: async ({ limit }) => {
        console.log('[Tool] memory_get (tool):', { limit });
        const result = await executeMemoryGet({ limit });
        return result;
      },
    }),
    memory_write: tool({
      description: '保存重要信息到长期记忆。将用户告诉你的重要信息保存为记忆，以便后续记住。',
      inputSchema: z.object({
        content: z.string().describe('要记忆的内容'),
        type: z.enum(['fact', 'preference', 'event', 'relationship']).optional().describe('记忆类型：fact(事实), preference(偏好), event(事件), relationship(关系)'),
        importance: z.number().min(0).max(1).optional().describe('重要性等级 0-1，默认为 0.5'),
      }),
      execute: async ({ content, type, importance }) => {
        console.log('[Tool] memory_write (tool):', { content: content.substring(0, 30), type, importance });
        const result = await executeMemoryWrite({ content, type, importance });
        return result;
      },
    }),
    get_personality: tool({
      description: '获取人格设置信息。读取AI的身份、性格、说话风格等设置。',
      inputSchema: z.object({
        file: z.enum(['SOUL', 'IDENTITY', 'USER', 'AGENTS']).optional().describe('人格文件类型：SOUL(价值观), IDENTITY(身份), USER(用户画像), AGENTS(行为协议)'),
      }),
      execute: async ({ file }) => {
        console.log('[Tool] get_personality (tool):', { file });
        const result = await executeGetPersonality({ file });
        return result;
      },
    }),
  };
}

/**
 * 创建简化版工具（仅包含 execute，无 schema）
 * 适用于不支持工具调用的模型
 */
export function createSimpleTools() {
  return {
    readFile: async (path: string): Promise<unknown> => {
      return executeReadFile({ path });
    },
    writeFile: async (path: string, content: string): Promise<unknown> => {
      return executeWriteFile({ path, content });
    },
    appendFile: async (path: string, content: string): Promise<unknown> => {
      return executeAppendFile({ path, content });
    },
    memory_search: async (query: string): Promise<unknown> => {
      return executeMemorySearch({ query });
    },
    memory_get: async (limit?: number): Promise<unknown> => {
      return executeMemoryGet({ limit });
    },
    memory_write: async (content: string, type?: string, importance?: number): Promise<unknown> => {
      return executeMemoryWrite({ content, type, importance });
    },
    get_personality: async (file?: string): Promise<unknown> => {
      return executeGetPersonality({ file });
    },
  };
}

/**
 * 获取工具列表（用于显示给用户）
 */
export function getToolDescriptions(): Array<{ name: string; description: string }> {
  return [
    { name: 'readFile', description: '读取工作区文件的内容' },
    { name: 'writeFile', description: '写入或覆盖工作区文件' },
    { name: 'appendFile', description: '追加内容到文件末尾' },
    { name: 'memory_search', description: '搜索长期记忆' },
    { name: 'memory_get', description: '获取长期记忆列表' },
    { name: 'memory_write', description: '保存重要信息到长期记忆' },
    { name: 'get_personality', description: '获取人格设置信息' },
  ];
}
