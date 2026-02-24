import * as FileSystem from 'expo-file-system/legacy';
import { generateText, Output } from 'ai';
import { z } from 'zod/v4';
import { getWorkspaceUri, formatDate } from './workspace';
import { createProvider, type AIConfig } from '@/services/ai';
import type { Milestone, MilestoneFormData, MilestoneType, MilestoneSource, MilestoneAnalysisResult } from './milestone';
import type { MemoryItem } from './memory';

// ==================== 常量定义 ====================

const MILESTONES_FILE = 'milestones.json';

// ==================== 里程碑文件路径 ====================

/**
 * 获取里程碑文件 URI
 */
function getMilestonesFileUri(): string {
  return `${getWorkspaceUri()}${MILESTONES_FILE}`;
}

// ==================== 里程碑存储操作 ====================

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 读取里程碑文件
 */
async function readMilestonesFile(): Promise<Milestone[]> {
  try {
    const uri = getMilestonesFileUri();
    const fileInfo = await FileSystem.getInfoAsync(uri);

    if (!fileInfo.exists) {
      return [];
    }

    const content = await FileSystem.readAsStringAsync(uri);
    return JSON.parse(content) as Milestone[];
  } catch (error) {
    console.error('Failed to read milestones file:', error);
    return [];
  }
}

/**
 * 写入里程碑文件
 */
async function writeMilestonesFile(milestones: Milestone[]): Promise<boolean> {
  try {
    const uri = getMilestonesFileUri();
    const content = JSON.stringify(milestones, null, 2);

    await FileSystem.writeAsStringAsync(uri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    return true;
  } catch (error) {
    console.error('Failed to write milestones file:', error);
    return false;
  }
}

// ==================== 公共接口 ====================

/**
 * 获取所有里程碑（按日期倒序）
 */
export async function getAllMilestones(): Promise<Milestone[]> {
  const milestones = await readMilestonesFile();
  // 按日期倒序排序
  return milestones.sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * 获取单个里程碑
 */
export async function getMilestoneById(id: string): Promise<Milestone | null> {
  const milestones = await readMilestonesFile();
  return milestones.find(m => m.id === id) || null;
}

/**
 * 添加新里程碑
 */
export async function addMilestone(data: MilestoneFormData): Promise<Milestone | null> {
  try {
    const milestones = await readMilestonesFile();

    const newMilestone: Milestone = {
      id: generateId(),
      title: data.title.trim(),
      description: data.description.trim(),
      date: data.date,
      emoji: data.emoji || '⭐',
      createdAt: new Date().toISOString(),
    };

    milestones.push(newMilestone);

    const success = await writeMilestonesFile(milestones);

    if (success) {
      return newMilestone;
    }

    return null;
  } catch (error) {
    console.error('Failed to add milestone:', error);
    return null;
  }
}

/**
 * 更新里程碑
 */
export async function updateMilestone(
  id: string,
  data: Partial<MilestoneFormData>
): Promise<Milestone | null> {
  try {
    const milestones = await readMilestonesFile();
    const index = milestones.findIndex(m => m.id === id);

    if (index === -1) {
      return null;
    }

    const updatedMilestone: Milestone = {
      ...milestones[index],
      ...(data.title !== undefined && { title: data.title.trim() }),
      ...(data.description !== undefined && { description: data.description.trim() }),
      ...(data.date !== undefined && { date: data.date }),
      ...(data.emoji !== undefined && { emoji: data.emoji }),
    };

    milestones[index] = updatedMilestone;

    const success = await writeMilestonesFile(milestones);

    if (success) {
      return updatedMilestone;
    }

    return null;
  } catch (error) {
    console.error('Failed to update milestone:', error);
    return null;
  }
}

/**
 * 删除里程碑
 */
export async function deleteMilestone(id: string): Promise<boolean> {
  try {
    const milestones = await readMilestonesFile();
    const filteredMilestones = milestones.filter(m => m.id !== id);

    return await writeMilestonesFile(filteredMilestones);
  } catch (error) {
    console.error('Failed to delete milestone:', error);
    return false;
  }
}

/**
 * 格式化日期为中文显示
 */
export function formatDateChinese(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  return `${year}年${month}月${day}日`;
}

/**
 * 获取默认日期（今天）
 */
export function getDefaultDate(): string {
  return formatDate(new Date());
}

// ==================== AI 里程碑分析 ====================

/**
 * 构建里程碑分析的 System Prompt
 */
function buildMilestoneAnalysisPrompt(
  userMessage: string,
  aiResponse: string,
  memories?: MemoryItem[]
): string {
  // 在prompt中加入记忆内容
  const memorySection = memories && memories.length > 0
    ? `\n\n## 本次分析出的记忆\n${memories.map(m => `- [${m.type}] ${m.content}`).join('\n')}`
    : '';

  return `你是一个里程碑分析助手。你的任务是从对话中判断是否产生了值得记录的里程碑事件。

## 任务
分析以下对话，判断是否产生了里程碑事件。${memorySection}

## 对话
用户说: ${userMessage}
AI回复: ${aiResponse}

## 里程碑类型定义
- first: 第一次经历（第一次做某事）
- breakthrough: 突破性进展（重大改变或进展）
- achievement: 成就达成（完成目标或任务）
- emotional: 情感时刻（深刻情感交流）
- memory: 特别回忆（有意义的共同经历）
- growth: 成长进步（用户的成长或改变）

## 输出格式
请严格按照以下 JSON 格式输出：
{
  "shouldCreate": true/false,
  "milestone": {
    "title": "里程碑标题（简短，5-15字）",
    "description": "里程碑描述（50字以内）",
    "type": "first" | "breakthrough" | "achievement" | "emotional" | "memory" | "growth",
    "emoji": "对应的emoji表情"
  }
}

## 判断标准
- shouldCreate: 只有当对话中产生了里程碑级别的重要事件时才为 true
- 日常聊天、普通问候不要创建里程碑
- 用户分享重要信息、AI帮助用户解决问题、情感交流等可以创建里程碑

请直接输出 JSON，不要包含其他内容。`;
}

/**
 * 根据里程碑类型获取默认Emoji
 */
function getEmojiByType(type: MilestoneType): string {
  const emojiMap: Record<MilestoneType, string> = {
    first: '🌟',
    breakthrough: '🚀',
    achievement: '🎯',
    emotional: '❤️',
    memory: '📸',
    growth: '🌱',
  };
  return emojiMap[type] || '⭐';
}

/**
 * 使用 AI 分析对话并判断是否需要创建里程碑
 */
export async function analyzeMilestoneWithAI(
  config: AIConfig,
  userMessage: string,
  aiResponse: string,
  memories?: MemoryItem[]
): Promise<MilestoneAnalysisResult> {
  try {
    const provider = createProvider(config);
    const prompt = buildMilestoneAnalysisPrompt(userMessage, aiResponse, memories);

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          shouldCreate: z.boolean(),
          milestone: z.object({
            title: z.string(),
            description: z.string(),
            type: z.enum(['first', 'breakthrough', 'achievement', 'emotional', 'memory', 'growth']),
            emoji: z.string(),
          }).optional(),
        }),
      }),
    });

    const parsed = result.output;

    return {
      shouldCreate: parsed.shouldCreate,
      milestone: parsed.milestone
        ? {
            ...parsed.milestone,
            emoji: parsed.milestone.emoji || getEmojiByType(parsed.milestone.type),
          }
        : undefined,
    };
  } catch (error) {
    console.error('Failed to analyze milestone with AI:', error);
    return {
      shouldCreate: false,
    };
  }
}

/**
 * AI自动创建里程碑
 */
export async function createMilestoneFromAI(
  config: AIConfig,
  userMessage: string,
  aiResponse: string,
  memories?: MemoryItem[]
): Promise<Milestone | null> {
  try {
    // 分析是否需要创建里程碑
    const analysisResult = await analyzeMilestoneWithAI(config, userMessage, aiResponse, memories);

    if (!analysisResult.shouldCreate || !analysisResult.milestone) {
      return null;
    }

    const { title, description, type, emoji } = analysisResult.milestone;

    // 创建里程碑
    const newMilestone: Milestone = {
      id: generateId(),
      title,
      description,
      date: formatDate(new Date()),
      emoji,
      createdAt: new Date().toISOString(),
      type,
      source: 'ai',
    };

    // 保存到文件
    const milestones = await readMilestonesFile();
    milestones.push(newMilestone);

    const success = await writeMilestonesFile(milestones);

    if (success) {
      return newMilestone;
    }

    return null;
  } catch (error) {
    console.error('Failed to create milestone from AI:', error);
    return null;
  }
}

/**
 * 检查是否已存在相似的里程碑（避免重复创建）
 */
export async function hasSimilarMilestone(title: string, daysThreshold: number = 7): Promise<boolean> {
  const milestones = await readMilestonesFile();
  const now = new Date();

  return milestones.some(m => {
    if (m.source !== 'ai') return false;

    // 检查标题相似度
    const similarity = calculateSimilarity(m.title, title);
    if (similarity > 0.7) {
      // 检查时间间隔
      const milestoneDate = new Date(m.date);
      const diffDays = Math.floor((now.getTime() - milestoneDate.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays < daysThreshold;
    }
    return false;
  });
}

/**
 * 计算两个字符串的相似度（简单实现）
 */
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();

  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;

  // 简单的编辑距离计算
  const len1 = s1.length;
  const len2 = s2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const distance = matrix[len1][len2];
  const maxLen = Math.max(len1, len2);
  return 1 - distance / maxLen;
}

// ==================== 刷新里程碑 ====================

/**
 * 刷新所有里程碑 - 分析对话历史重新生成里程碑
 */
export async function refreshAllMilestones(
  config: AIConfig,
  conversationId: string = 'main'
): Promise<{
  success: boolean;
  newMilestones: Milestone[];
  errors: string[];
}> {
  const errors: string[] = [];
  const newMilestones: Milestone[] = [];

  try {
    // 1. 获取对话历史（最近100条）
    const { getLatestMessages } = await import('@/lib/message-store');
    const messages = await getLatestMessages(conversationId, 100);

    if (messages.length === 0) {
      return { success: true, newMilestones: [], errors: ['暂无对话历史'] };
    }

    // 2. 构建对话历史文本
    const conversationText = messages
      .map(m => `${m.role === 'user' ? '用户' : 'AI'}: ${m.content}`)
      .join('\n\n');

    // 3. 构建批量分析 prompt
    const prompt = `你是一个里程碑分析助手。你的任务是从对话历史中识别出值得记录的里程碑事件。

## 对话历史
${conversationText}

## 里程碑类型定义
- first: 第一次经历（第一次做某事）
- breakthrough: 突破性进展（重大改变或进展）
- achievement: 成就达成（完成目标或任务）
- emotional: 情感时刻（深刻情感交流）
- memory: 特别回忆（有意义的共同经历）
- growth: 成长进步（用户的成长或改变）

## 输出格式
请严格按照以下 JSON 数组格式输出：
[
  {
    "title": "里程碑标题（简短，5-15字）",
    "description": "里程碑描述（50字以内）",
    "type": "first" | "breakthrough" | "achievement" | "emotional" | "memory" | "growth",
    "emoji": "对应的emoji表情"
  }
]

## 判断标准
- 只输出值得记录的里程碑事件（重要事件、第一次、情感时刻等）
- 日常聊天、普通问候不要输出
- 如果没有里程碑，返回空数组 []

请直接输出 JSON，不要包含其他内容。`;

    // 4. 调用 AI 分析
    const provider = createProvider(config);
    const { generateText, Output } = await import('ai');

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.array(z.object({
          title: z.string(),
          description: z.string(),
          type: z.enum(['first', 'breakthrough', 'achievement', 'emotional', 'memory', 'growth']),
          emoji: z.string(),
        })),
      }),
    });

    const parsedMilestones = result.output;

    if (!parsedMilestones || parsedMilestones.length === 0) {
      return { success: true, newMilestones: [], errors: [] };
    }

    // 5. 读取现有里程碑并过滤
    const existingMilestones = await readMilestonesFile();
    const existingTitles = new Set(existingMilestones.map(m => m.title));

    // 6. 创建不重复的新里程碑
    for (const m of parsedMilestones) {
      // 检查是否已存在
      const isExisting = existingTitles.has(m.title) ||
        await hasSimilarMilestone(m.title, 30);

      if (!isExisting) {
        const newMilestone: Milestone = {
          id: generateId(),
          title: m.title,
          description: m.description,
          date: formatDate(new Date()),
          emoji: m.emoji || getEmojiByType(m.type),
          type: m.type,
          source: 'ai',
          createdAt: new Date().toISOString(),
        };

        newMilestones.push(newMilestone);
        existingMilestones.push(newMilestone);
        existingTitles.add(m.title);
      }
    }

    // 7. 保存到文件
    if (newMilestones.length > 0) {
      await writeMilestonesFile(existingMilestones);
    }

    return { success: true, newMilestones, errors };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    console.error('刷新里程碑失败:', error);
    return { success: false, newMilestones: [], errors: [errorMessage] };
  }
}
