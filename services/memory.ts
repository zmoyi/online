import { generateText, Output } from 'ai';
import { z } from 'zod/v4';
import {
  getCoreFileUri,
  getDailyLogUri,
  readCoreFile,
  writeCoreFile,
  appendCoreFile,
  appendDailyLog,
  readDailyLog,
  formatDate,
  CORE_FILES,
} from './workspace';
import { loadConfig, createProvider, type AIConfig } from './ai/AIService';
import { buildMemoryAnalysisPrompt, buildMemoryDuplicateCheckPrompt } from './ai/prompts';

// ==================== 记忆去重工具 ====================

/**
 * 使用AI判断记忆是否重复
 */
async function checkMemoryDuplicateWithAI(
  config: AIConfig,
  newMemory: string,
  existingMemories: MemoryItem[]
): Promise<boolean> {
  try {
    const provider = createProvider(config);

    // 使用集中的提示词构建函数
    const prompt = buildMemoryDuplicateCheckPrompt(
      newMemory,
      existingMemories.map(m => ({ type: m.type, content: m.content }))
    );

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          isDuplicate: z.boolean(),
          reason: z.string(),
        }),
      }),
    });

    const parsed = result.output;
    console.log('[Memory] AI判断重复:', parsed.isDuplicate, parsed.reason);

    return parsed.isDuplicate;
  } catch (error) {
    console.error('[Memory] AI判断重复失败:', error);
    // AI判断失败时使用相似度算法作为后备
    return false;
  }
}

/**
 * 计算两个字符串的相似度（0-1）
 */
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().replace(/\s+/g, '');
  const s2 = str2.toLowerCase().replace(/\s+/g, '');

  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;

  // 简单的词序比较
  const words1 = s1.split('');
  const words2 = s2.split('');
  let matches = 0;

  for (const char of words1) {
    if (words2.includes(char)) {
      matches++;
    }
  }

  return matches / Math.max(words1.length, words2.length);
}

/**
 * 检查记忆是否已存在（相似度检查）
 */
async function isMemoryDuplicate(
  content: string,
  existingMemories: MemoryItem[],
  config?: AIConfig
): Promise<boolean> {
  // 如果有config且有人工智能，使用AI判断
  if (config && existingMemories.length > 0) {
    try {
      const isDuplicate = await checkMemoryDuplicateWithAI(config, content, existingMemories);
      return isDuplicate;
    } catch (error) {
      console.error('[Memory] AI判断失败，使用相似度算法:', error);
    }
  }

  // 否则使用相似度算法作为后备
  const threshold = 0.7; // 相似度阈值

  for (const existing of existingMemories) {
    const similarity = calculateSimilarity(content, existing.content);
    if (similarity >= threshold) {
      return true;
    }
  }

  return false;
}

// ==================== 类型定义 ====================

// 记忆类型
export type MemoryType = 'fact' | 'preference' | 'event' | 'relationship';

// 记忆项结构
export interface MemoryItem {
  type: MemoryType;
  content: string;
  importance: number; // 0-1
  createdAt: string;
  source: string; // 来源对话
}

// 记忆分析结果
export interface MemoryAnalysisResult {
  shouldRemember: boolean;
  memories: MemoryItem[];
  summary?: string;
}

// ==================== 记忆计数器 ====================

// 注意：JavaScript 是单线程的，此计数器在常规使用场景下是安全的
// 但在极端情况下（如快速连续调用）可能存在竞态条件
// 如需更强保证，可考虑使用 React State 或 Mutex
let memorySaveCount = 0; // 保存记忆的计数，达到10时自动去重

/**
 * 获取当前记忆计数
 */
export function getMemorySaveCount(): number {
  return memorySaveCount;
}

/**
 * 增加记忆计数并检查是否需要去重
 */
async function checkAndDeduplicate(): Promise<boolean> {
  memorySaveCount++;

  // 每保存10条记忆后自动去重
  if (memorySaveCount >= 10) {
    console.log('[Memory] 自动去重触发（已保存10条）');
    const result = await deduplicateMemories();
    memorySaveCount = 0; // 重置计数
    return result.success;
  }

  return false;
}

// 触发类型
export type TriggerType = 'keyword' | 'agent' | 'auto';

/**
 * 关键词列表 - 包含这些词时会触发记忆
 */
export const MEMORY_KEYWORDS = [
  '记住',
  '记住它',
  '请记住',
  '帮我记住',
  '我的名字',
  '我叫',
  '我叫做',
  '我喜欢',
  '我讨厌',
  '我的爱好',
  '我的兴趣',
  '我的生日',
  '我是',
  '我的',
  '不要忘记',
  '别忘了',
  '记得',
];

/**
 * 判断是否包含记忆关键词
 */
export function containsMemoryKeyword(text: string): boolean {
  const lowerText = text.toLowerCase();
  return MEMORY_KEYWORDS.some(keyword => lowerText.includes(keyword.toLowerCase()));
}


// ==================== AI 记忆分析 ====================

/**
 * 使用 AI 分析对话并提取记忆
 */
export async function analyzeConversationWithAI(
  config: AIConfig,
  userMessage: string,
  aiResponse: string
): Promise<MemoryAnalysisResult> {
  try {
    const provider = createProvider(config);
    const prompt = buildMemoryAnalysisPrompt(userMessage, aiResponse);

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          shouldRemember: z.boolean(),
          memories: z.array(
            z.object({
              type: z.enum(['fact', 'preference', 'event', 'relationship']),
              content: z.string(),
              importance: z.number().min(0).max(1),
              createdAt: z.string(),
              source: z.string(),
            })
          ),
          summary: z.string().optional(),
        }),
      }),
    });

    const parsed = result.output;

    return {
      shouldRemember: parsed.shouldRemember,
      memories: parsed.memories,
      summary: parsed.summary,
    };
  } catch (error) {
    console.error('Failed to analyze conversation with AI:', error);
    return {
      shouldRemember: false,
      memories: [],
    };
  }
}

// ==================== 记忆存储接口 ====================

/**
 * 将记忆项转换为 Markdown 格式
 */
function memoryItemToMarkdown(item: MemoryItem): string {
  const typeLabel = {
    fact: '📌 事实',
    preference: '❤️ 偏好',
    event: '📅 事件',
    relationship: '🤝 关系',
  }[item.type];

  return `### ${typeLabel}

- **内容**: ${item.content}
- **重要性**: ${Math.round(item.importance * 100)}%
- **日期**: ${item.createdAt}
- **来源**: "${item.source}"

---`;
}

/**
 * 保存记忆到长期记忆文件（带去重）
 */
export async function saveToMemory(item: MemoryItem, config?: AIConfig): Promise<boolean> {
  try {
    // 读取现有记忆
    const existingMemory = await readCoreFile(CORE_FILES.MEMORY);

    // 去重检查
    if (existingMemory) {
      const existingMemories = await getAllMemories();
      const isDuplicate = await isMemoryDuplicate(item.content, existingMemories, config);

      if (isDuplicate) {
        console.log('[Memory] 跳过重复记忆:', item.content.substring(0, 30));
        return false;
      }
    }

    const memoryMarkdown = memoryItemToMarkdown(item);

    let success = false;
    if (existingMemory) {
      // 追加新记忆
      const newContent = `${existingMemory}\n\n${memoryMarkdown}`;
      success = await writeCoreFile(CORE_FILES.MEMORY, newContent);
    } else {
      // 创建新记忆文件
      const header = `# MEMORY.md - 长期核心记忆

这里是存储最重要记忆的地方。
重要程度：高

---

`;
      success = await writeCoreFile(CORE_FILES.MEMORY, header + memoryMarkdown);
    }

    // 保存成功后检查是否需要去重
    if (success) {
      checkAndDeduplicate().catch(err => {
        console.error('[Memory] 自动去重失败:', err);
      });
    }

    return success;
  } catch (error) {
    console.error('Failed to save memory:', error);
    return false;
  }
}

/**
 * 保存多个记忆项
 */
export async function saveMemories(items: MemoryItem[], config?: AIConfig): Promise<{
  success: number;
  failed: number;
}> {
  let success = 0;
  let failed = 0;

  for (const item of items) {
    const result = await saveToMemory(item, config);
    if (result) {
      success++;
    } else {
      failed++;
    }
  }

  return { success, failed };
}

/**
 * 保存对话到每日日志
 */
export async function saveToDailyLog(
  userMessage: string,
  aiResponse: string,
  date?: Date
): Promise<boolean> {
  try {
    const now = date || new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timestamp = `${year}年${month}月${day}日 ${hours}:${minutes}`;

    const logEntry = `## ${timestamp}

**用户**: ${userMessage}

**AI**: ${aiResponse}

---

`;

    console.log('[Memory] 保存到每日日志...');
    const result = await appendDailyLog(logEntry, date);
    console.log('[Memory] 保存每日日志结果:', result);
    return result;
  } catch (error) {
    console.error('Failed to save to daily log:', error);
    return false;
  }
}

/**
 * 读取长期记忆内容
 */
export async function getMemoryContent(): Promise<string | null> {
  return await readCoreFile(CORE_FILES.MEMORY);
}

/**
 * 读取指定日期的日志
 */
export async function getDailyLogContent(date?: Date): Promise<string | null> {
  return await readDailyLog(date);
}

// ==================== 触发记忆逻辑 ====================

/**
 * 触发记忆的处理
 */
export async function processMemoryTrigger(
  triggerType: TriggerType,
  config: AIConfig,
  userMessage: string,
  aiResponse: string
): Promise<{
  triggered: boolean;
  savedToMemory: boolean;
  savedToLog: boolean;
  memories: MemoryItem[];
}> {
  let shouldTrigger = false;
  let analysisResult: MemoryAnalysisResult | null = null;

  // 根据触发类型决定是否触发
  switch (triggerType) {
    case 'keyword':
      // 关键词触发
      shouldTrigger = containsMemoryKeyword(userMessage);
      break;

    case 'agent':
      // AI 分析触发 - 总是分析，但不一定会保存
      shouldTrigger = true;
      break;

    case 'auto':
      // 自动触发 - 关键词或 AI 判断
      shouldTrigger = containsMemoryKeyword(userMessage);
      break;

    default:
      shouldTrigger = false;
  }

  // 如果需要触发，进行记忆分析
  if (shouldTrigger) {
    analysisResult = await analyzeConversationWithAI(config, userMessage, aiResponse);
  }

  // 保存到每日日志（总是保存）
  const savedToLog = await saveToDailyLog(userMessage, aiResponse);

  // 保存到长期记忆（根据分析结果）
  let savedToMemory = false;
  if (analysisResult && analysisResult.shouldRemember && analysisResult.memories.length > 0) {
    const saveResult = await saveMemories(analysisResult.memories, config);
    savedToMemory = saveResult.success > 0;
  }

  return {
    triggered: shouldTrigger,
    savedToMemory,
    savedToLog,
    memories: analysisResult?.memories || [],
  };
}

/**
 * 简单的记忆触发（仅关键词）
 */
export async function processKeywordTrigger(
  userMessage: string,
  aiResponse: string
): Promise<{
  triggered: boolean;
  savedToLog: boolean;
}> {
  const hasKeyword = containsMemoryKeyword(userMessage);

  // 保存到每日日志（总是保存）
  const savedToLog = await saveToDailyLog(userMessage, aiResponse);

  return {
    triggered: hasKeyword,
    savedToLog,
  };
}

// ==================== 记忆查询接口 ====================

/**
 * 搜索记忆（简单文本搜索）
 */
export async function searchMemories(query: string): Promise<MemoryItem[]> {
  const memoryContent = await getMemoryContent();

  if (!memoryContent) {
    return [];
  }

  // 简单实现：按行搜索包含查询内容的记忆
  // TODO: 后续可以使用向量搜索（expo-sqlite）实现更精准的搜索
  const lines = memoryContent.split('\n');
  const results: MemoryItem[] = [];
  let currentItem: Partial<MemoryItem> | null = null;
  let currentContent: string[] = [];

  for (const line of lines) {
    if (line.startsWith('### ')) {
      // 保存之前的项
      if (currentItem && currentItem.type && currentContent.length > 0) {
        results.push({
          ...(currentItem as MemoryItem),
          content: currentContent.join('\n'),
        });
      }

      // 解析新的记忆项
      const typeMatch = line.match(/📌 事实|❤️ 偏好|📅 事件|🤝 关系/);
      if (typeMatch) {
        const typeMap: Record<string, MemoryType> = {
          '📌 事实': 'fact',
          '❤️ 偏好': 'preference',
          '📅 事件': 'event',
          '🤝 关系': 'relationship',
        };
        currentItem = {
          type: typeMap[typeMatch[0]],
        };
        currentContent = [];
      }
    } else if (line.includes('**内容**:')) {
      currentContent.push(line.replace('**内容**:', '').trim());
    } else if (line.includes('**重要性**:')) {
      const importanceMatch = line.match(/\d+/);
      if (importanceMatch && currentItem) {
        currentItem.importance = parseInt(importanceMatch[0]) / 100;
      }
    } else if (line.includes('**日期**:')) {
      const dateMatch = line.match(/\d{4}-\d{2}-\d{2}/);
      if (dateMatch && currentItem) {
        currentItem.createdAt = dateMatch[0];
      }
    } else if (line.includes('**来源**:')) {
      const sourceMatch = line.match(/"([^"]+)"/);
      if (sourceMatch && currentItem) {
        currentItem.source = sourceMatch[1];
      }
    }
  }

  // 保存最后一项
  if (currentItem && currentItem.type && currentContent.length > 0) {
    results.push({
      ...(currentItem as MemoryItem),
      content: currentContent.join('\n'),
    });
  }

  // 过滤包含查询的结果
  const lowerQuery = query.toLowerCase();
  return results.filter(
    item =>
      item.content.toLowerCase().includes(lowerQuery) ||
      item.source.toLowerCase().includes(lowerQuery)
  );
}

/**
 * 获取所有记忆项
 */
export async function getAllMemories(): Promise<MemoryItem[]> {
  const memoryContent = await getMemoryContent();

  if (!memoryContent) {
    return [];
  }

  // 解析记忆文件为 MemoryItem 数组
  const results: MemoryItem[] = [];
  const lines = memoryContent.split('\n');
  let currentItem: Partial<MemoryItem> | null = null;
  let currentContent: string[] = [];
  let inContent = false;

  for (const line of lines) {
    if (line.startsWith('### ')) {
      // 保存之前的项
      if (currentItem && currentItem.type && currentContent.length > 0) {
        results.push({
          ...(currentItem as MemoryItem),
          content: currentContent.join('\n').trim(),
        });
      }

      // 解析新的记忆项
      const typeMatch = line.match(/📌 事实|❤️ 偏好|📅 事件|🤝 关系/);
      if (typeMatch) {
        const typeMap: Record<string, MemoryType> = {
          '📌 事实': 'fact',
          '❤️ 偏好': 'preference',
          '📅 事件': 'event',
          '🤝 关系': 'relationship',
        };
        currentItem = {
          type: typeMap[typeMatch[0]],
        };
        currentContent = [];
        inContent = false;
      }
    } else if (line.includes('**内容**:')) {
      currentContent.push(line.replace('**内容**:', '').trim());
      inContent = true;
    } else if (inContent && line.trim().startsWith('-') && !line.includes('**:')) {
      currentContent.push(line.trim());
    } else if (line.includes('**重要性**:')) {
      const importanceMatch = line.match(/\d+/);
      if (importanceMatch && currentItem) {
        currentItem.importance = parseInt(importanceMatch[0]) / 100;
      }
    } else if (line.includes('**日期**:')) {
      const dateMatch = line.match(/\d{4}-\d{2}-\d{2}/);
      if (dateMatch && currentItem) {
        currentItem.createdAt = dateMatch[0];
      }
    } else if (line.includes('**来源**:')) {
      const sourceMatch = line.match(/"([^"]+)"/);
      if (sourceMatch && currentItem) {
        currentItem.source = sourceMatch[1];
      }
    }
  }

  // 保存最后一项
  if (currentItem && currentItem.type && currentContent.length > 0) {
    results.push({
      ...(currentItem as MemoryItem),
      content: currentContent.join('\n').trim(),
    });
  }

  return results;
}

/**
 * 清理重复的记忆
 */
export async function deduplicateMemories(): Promise<{
  success: boolean;
  removed: number;
  remaining: number;
}> {
  try {
    const memories = await getAllMemories();

    if (memories.length === 0) {
      return { success: true, removed: 0, remaining: 0 };
    }

    const uniqueMemories: MemoryItem[] = [];
    const removedContents: string[] = [];

    for (const memory of memories) {
      const isDuplicate = await isMemoryDuplicate(memory.content, uniqueMemories);

      if (!isDuplicate) {
        uniqueMemories.push(memory);
      } else {
        removedContents.push(memory.content.substring(0, 30));
      }
    }

    // 如果有重复，重新生成文件
    if (removedContents.length > 0) {
      const header = `# MEMORY.md - 长期核心记忆

这里是存储最重要记忆的地方。
重要程度：高

---

`;

      const contentParts = uniqueMemories.map(m => memoryItemToMarkdown(m));
      const newContent = header + contentParts.join('\n\n');

      await writeCoreFile(CORE_FILES.MEMORY, newContent);

      console.log('[Memory] 清理重复记忆:', removedContents.length, '条');
    }

    return {
      success: true,
      removed: removedContents.length,
      remaining: uniqueMemories.length,
    };
  } catch (error) {
    console.error('Failed to deduplicate memories:', error);
    return {
      success: false,
      removed: 0,
      remaining: 0,
    };
  }
}

// ==================== 导出功能 ====================

/**
 * 导出记忆数据
 */
export async function exportMemoryData(): Promise<{
  success: boolean;
  content: string;
  filename: string;
}> {
  try {
    const memoryContent = await getMemoryContent();
    const dateStr = formatDate(new Date());
    const filename = `memory_export_${dateStr}.md`;

    return {
      success: true,
      content: memoryContent || '# 没有记忆数据\n',
      filename,
    };
  } catch (error) {
    console.error('Failed to export memory:', error);
    return {
      success: false,
      content: '',
      filename: '',
    };
  }
}
