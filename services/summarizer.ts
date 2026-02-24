/**
 * 摘要生成器模块
 *
 * 功能：
 * - 历史消息压缩算法
 * - 摘要格式定义
 * - 支持流式和非流式摘要生成
 */

import { Message } from '@/lib/chat';
import { createProvider, type AIConfig } from './ai';
import { streamText, generateText } from 'ai';
import {
  SUMMARY_SYSTEM_PROMPT,
  buildSummaryPrompt,
  buildSummaryPromptWithTimeRange,
} from './ai/prompts';

// ==================== 类型定义 ====================

/** 摘要结果 */
export interface SummaryResult {
  /** 摘要内容 */
  summary: string;
  /** 被摘要的消息数量 */
  messageCount: number;
  /** 摘要生成时间 */
  generatedAt: Date;
  /** 摘要的起始时间范围 */
  startDate?: Date;
  /** 摘要的结束时间范围 */
  endDate?: Date;
}

/** 摘要配置 */
export interface SummarizerConfig {
  /** 每条消息的最大字符数（用于构建提示词） */
  maxMessageLength: number;
  /** 摘要生成后保留的消息数量（用于保持上下文连贯性） */
  keepRecentMessages: number;
  /** 是否启用时间范围信息 */
  includeTimeRange: boolean;
}

/** 默认摘要配置 */
export const DEFAULT_SUMMARIZER_CONFIG: SummarizerConfig = {
  maxMessageLength: 300,
  keepRecentMessages: 3,
  includeTimeRange: true,
};

// ==================== 核心摘要生成函数 ====================

/**
 * 生成摘要（流式版本）
 *
 * @param config AI 配置
 * @param messages 要摘要的消息数组
 * @param summarizerConfig 摘要配置
 * @returns AsyncGenerator<string> 流式输出摘要
 */
export async function* generateSummaryStream(
  config: AIConfig,
  messages: Message[],
  summarizerConfig: SummarizerConfig = DEFAULT_SUMMARIZER_CONFIG
): AsyncGenerator<string> {
  if (messages.length === 0) {
    return;
  }

  const provider = createProvider(config);

  // 确定时间范围
  const startDate = messages[0].timestamp;
  const endDate = messages[messages.length - 1].timestamp;

  // 构建提示词
  const prompt = summarizerConfig.includeTimeRange
    ? buildSummaryPromptWithTimeRange(messages, summarizerConfig.maxMessageLength, startDate, endDate)
    : buildSummaryPrompt(messages, summarizerConfig.maxMessageLength);

  const result = streamText({
    model: provider.chat(config.model),
    messages: [
      { role: 'system', content: SUMMARY_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
  });

  for await (const chunk of result.textStream) {
    yield chunk;
  }
}

/**
 * 生成摘要（非流式版本）
 *
 * @param config AI 配置
 * @param messages 要摘要的消息数组
 * @param summarizerConfig 摘要配置
 * @returns Promise<SummaryResult> 摘要结果
 */
export async function generateSummary(
  config: AIConfig,
  messages: Message[],
  summarizerConfig: SummarizerConfig = DEFAULT_SUMMARIZER_CONFIG
): Promise<SummaryResult> {
  if (messages.length === 0) {
    return {
      summary: '',
      messageCount: 0,
      generatedAt: new Date(),
    };
  }

  const provider = createProvider(config);

  // 确定时间范围
  const startDate = messages[0].timestamp;
  const endDate = messages[messages.length - 1].timestamp;

  // 构建提示词
  const prompt = summarizerConfig.includeTimeRange
    ? buildSummaryPromptWithTimeRange(messages, summarizerConfig.maxMessageLength, startDate, endDate)
    : buildSummaryPrompt(messages, summarizerConfig.maxMessageLength);

  // 使用 generateText 获取完整响应
  const result = await generateText({
    model: provider.chat(config.model),
    messages: [
      { role: 'system', content: SUMMARY_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
  });

  return {
    summary: result.text,
    messageCount: messages.length,
    generatedAt: new Date(),
    startDate,
    endDate,
  };
}

/**
 * 生成摘要（简化版本，使用 generateText）
 */
export async function generateSummarySimple(
  config: AIConfig,
  messages: Message[]
): Promise<SummaryResult> {
  if (messages.length === 0) {
    return {
      summary: '',
      messageCount: 0,
      generatedAt: new Date(),
    };
  }

  const provider = createProvider(config);
  const startDate = messages[0].timestamp;
  const endDate = messages[messages.length - 1].timestamp;

  const prompt = buildSummaryPrompt(messages, DEFAULT_SUMMARIZER_CONFIG.maxMessageLength);

  // 使用 generateText
  const { generateText } = await import('ai');
  const result = await generateText({
    model: provider.chat(config.model),
    messages: [
      { role: 'system', content: SUMMARY_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
  });

  // 获取完整文本
  const summaryContent = result.text;

  return {
    summary: summaryContent,
    messageCount: messages.length,
    generatedAt: new Date(),
    startDate,
    endDate,
  };
}

// ==================== 摘要格式 ====================

/**
 * 摘要格式化模板
 */
export interface SummaryTemplate {
  /** 标题 */
  title: string;
  /** 时间范围 */
  timeRange?: string;
  /** 消息数量 */
  messageCount: number;
  /** 摘要内容 */
  content: string;
}

/**
 * 格式化摘要输出
 */
export function formatSummaryOutput(result: SummaryResult): SummaryTemplate {
  let timeRange: string | undefined;

  if (result.startDate && result.endDate) {
    const startStr = result.startDate.toLocaleDateString();
    const endStr = result.endDate.toLocaleDateString();

    if (startStr === endStr) {
      timeRange = result.startDate.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } else {
      timeRange = `${result.startDate.toLocaleDateString()} - ${result.endDate.toLocaleDateString()}`;
    }
  }

  return {
    title: '对话摘要',
    timeRange,
    messageCount: result.messageCount,
    content: result.summary,
  };
}

// ==================== 摘要管理器 ====================

/**
 * 摘要管理器
 * 整合滑动窗口和摘要生成的功能
 */
export class SummaryManager {
  private config: SummarizerConfig;
  private currentSummary?: SummaryResult;

  constructor(config: Partial<SummarizerConfig> = {}) {
    this.config = {
      ...DEFAULT_SUMMARIZER_CONFIG,
      ...config,
    };
  }

  /**
   * 生成新摘要
   */
  async generate(aiConfig: AIConfig, messages: Message[]): Promise<SummaryResult> {
    const result = await generateSummarySimple(aiConfig, messages);
    this.currentSummary = result;
    return result;
  }

  /**
   * 获取当前摘要
   */
  getCurrentSummary(): SummaryResult | undefined {
    return this.currentSummary;
  }

  /**
   * 检查是否有有效摘要
   */
  hasSummary(): boolean {
    return !!this.currentSummary?.summary;
  }

  /**
   * 清除摘要
   */
  clear(): void {
    this.currentSummary = undefined;
  }

  /**
   * 获取摘要模板
   */
  getFormattedSummary(): SummaryTemplate | undefined {
    if (!this.currentSummary) {
      return undefined;
    }
    return formatSummaryOutput(this.currentSummary);
  }
}

// ==================== 工具函数 ====================

/**
 * 估算摘要的令牌数（粗略估算）
 */
export function estimateSummaryTokens(summary: string): number {
  // 粗略估算：中文约 1.5 字符/token，英文约 4 字符/token
  // 这里取平均值约 2 字符/token
  return Math.ceil(summary.length / 2);
}

/**
 * 计算消息数组的总字符数
 */
export function calculateMessagesTotalLength(messages: Message[]): number {
  return messages.reduce((total, msg) => total + msg.content.length, 0);
}

/**
 * 检查是否需要生成摘要（基于消息数量或字符数）
 */
export function shouldSummarize(
  messages: Message[],
  options: {
    minMessages?: number;
    maxMessages?: number;
    maxTotalLength?: number;
  } = {}
): boolean {
  const { minMessages = 10, maxMessages = 50, maxTotalLength = 10000 } = options;

  const messageCount = messages.length;
  const totalLength = calculateMessagesTotalLength(messages);

  // 消息数量在有效范围内且总长度超过阈值
  return messageCount >= minMessages && messageCount <= maxMessages && totalLength >= maxTotalLength;
}

// ==================== AI 会话摘要（欢迎页使用）====================

/**
 * AI总结最近会话
 * 用于欢迎页面显示最近对话的摘要
 */
export async function summarizeRecentConversations(
  config: AIConfig,
  conversationId: string = 'main'
): Promise<{
  success: boolean;
  summary: string;
  error?: string;
}> {
  try {
    // 1. 获取最近100条消息
    const { getLatestMessages } = await import('@/lib/message-store');
    const messages = await getLatestMessages(conversationId, 100);

    if (messages.length === 0) {
      return { success: true, summary: '暂无对话记录，开始我们的第一次聊天吧！' };
    }

    // 2. 构建对话内容
    const conversationText = messages
      .map((m) => `${m.role === 'user' ? '用户' : 'AI'}: ${m.content}`)
      .join('\n\n');

    // 3. 调用AI生成摘要
    const provider = createProvider(config);
    const { generateText } = await import('ai');

    const prompt = `请用50字以内总结以下对话的主题和要点：

${conversationText}

请直接返回摘要，不需要其他内容。`;

    const result = await generateText({
      model: provider.chat(config.model),
      messages: [{ role: 'user', content: prompt }],
    });

    const aiSummary = result.text.trim();

    return { success: true, summary: aiSummary };
  } catch (error) {
    console.error('[Summarizer] 会话摘要失败:', error);
    return {
      success: false,
      summary: '',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
