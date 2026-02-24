/**
 * 滑动窗口管理模块
 *
 * 功能：
 * - 管理对话消息的滑动窗口
 * - 自动将超出窗口的消息归档到存档
 * - 支持配置窗口大小
 */

import { Message } from './chat';

// ==================== 类型定义 ====================

/** 滑动窗口配置 */
export interface WindowConfig {
  /** 窗口大小（保留最近 N 条消息），默认 20 */
  windowSize: number;
  /** 是否保留系统提示在窗口中 */
  includeSystemPrompt?: boolean;
}

/** 窗口状态 */
export interface WindowState {
  /** 当前窗口内的消息 */
  messages: Message[];
  /** 被归档的历史消息（用于生成摘要） */
  archived: Message[];
  /** 当前保存的摘要 */
  summary?: string;
}

// ==================== 默认配置 ====================

/** 默认窗口配置 */
export const DEFAULT_WINDOW_CONFIG: WindowConfig = {
  windowSize: 100,
  includeSystemPrompt: false,
};

// ==================== 核心函数 ====================

/**
 * 创建新的窗口状态
 */
export function createWindowState(): WindowState {
  return {
    messages: [],
    archived: [],
  };
}

/**
 * 创建窗口配置
 */
export function createWindowConfig(options?: Partial<WindowConfig>): WindowConfig {
  return {
    ...DEFAULT_WINDOW_CONFIG,
    ...options,
  };
}

/**
 * 添加消息到窗口（自动滑动）
 *
 * @param state 当前窗口状态
 * @param message 新消息
 * @param config 窗口配置
 * @returns 新的窗口状态
 */
export function addMessageToWindow(
  state: WindowState,
  message: Message,
  config: WindowConfig
): WindowState {
  const newMessages = [...state.messages, message];

  // 如果超过窗口大小，将旧消息归档
  if (newMessages.length > config.windowSize) {
    const overflow = newMessages.splice(0, newMessages.length - config.windowSize);
    return {
      messages: newMessages,
      archived: [...state.archived, ...overflow],
    };
  }

  return {
    messages: newMessages,
    archived: state.archived,
  };
}

/**
 * 批量添加消息到窗口
 */
export function addMessagesToWindow(
  state: WindowState,
  messages: Message[],
  config: WindowConfig
): WindowState {
  let currentState = state;

  for (const message of messages) {
    currentState = addMessageToWindow(currentState, message, config);
  }

  return currentState;
}

/**
 * 获取当前窗口内的消息
 */
export function getWindowMessages(state: WindowState): Message[] {
  return state.messages;
}

/**
 * 获取归档的消息（用于摘要）
 */
export function getArchivedMessages(state: WindowState): Message[] {
  return state.archived;
}

/**
 * 获取所有消息（窗口 + 归档）
 */
export function getAllMessages(state: WindowState): Message[] {
  return [...state.archived, ...state.messages];
}

/**
 * 重置窗口状态
 */
export function resetWindowState(): WindowState {
  return createWindowState();
}

/**
 * 手动归档窗口消息到存档
 * 当需要强制生成摘要时调用
 */
export function archiveWindowMessages(state: WindowState): WindowState {
  return {
    messages: [],
    archived: [...state.archived, ...state.messages],
  };
}

/**
 * 检查是否需要生成摘要
 * 当归档消息达到一定数量时返回 true
 */
export function shouldGenerateSummary(state: WindowState, threshold: number = 10): boolean {
  return state.archived.length >= threshold;
}

/**
 * 压缩归档消息 - 将归档消息压缩成摘要并清理归档
 * 调用AI生成摘要后，使用此函数更新窗口状态
 */
export function compressArchive(
  state: WindowState,
  summary: string
): WindowState {
  return {
    messages: state.messages,
    archived: [],
    summary: summary,
  };
}

/**
 * 清除摘要 - 当开始新对话时清除保存的摘要
 */
export function clearSummary(state: WindowState): WindowState {
  return {
    ...state,
    summary: undefined,
  };
}

/**
 * 获取窗口统计信息
 */
export function getWindowStats(state: WindowState, config: WindowConfig): {
  windowCount: number;
  archivedCount: number;
  totalCount: number;
  windowUsage: number;
} {
  const windowCount = state.messages.length;
  const archivedCount = state.archived.length;
  const totalCount = windowCount + archivedCount;
  const windowSize = config?.windowSize ?? 0;
  const windowUsage = windowSize > 0 ? windowCount / windowSize : 0;

  return {
    windowCount,
    archivedCount,
    totalCount,
    windowUsage,
  };
}

// ==================== 消息格式转换 ====================

/**
 * 将窗口消息转换为 AI 服务所需格式
 */
export function formatMessagesForAI(messages: Message[]): { role: string; content: string }[] {
  return messages.map((msg) => ({
    role: msg.role === 'ai' ? 'assistant' : msg.role,
    content: msg.content,
  }));
}

/**
 * 准备发送的消息（包含摘要）
 */
export interface PreparedMessages {
  /** 发送的消息数组 */
  messages: { role: string; content: string }[];
  /** 是否包含摘要 */
  hasSummary: boolean;
  /** 摘要内容（如果有） */
  summary?: string;
}

export function prepareMessages(
  state: WindowState,
  currentMessage: Message,
  summary?: string
): PreparedMessages {
  const windowMessages = formatMessagesForAI(state.messages);

  // 如果有摘要，添加到消息开头
  if (summary) {
    return {
      messages: [
        {
          role: 'system',
          content: `[历史对话摘要]\n${summary}\n\n[以上是之前的对话摘要，以下是最近的消息]`,
        },
        ...windowMessages,
        formatMessageForAI(currentMessage),
      ],
      hasSummary: true,
      summary,
    };
  }

  return {
    messages: [...windowMessages, formatMessageForAI(currentMessage)],
    hasSummary: false,
  };
}

function formatMessageForAI(message: Message): { role: string; content: string } {
  return {
    role: message.role === 'ai' ? 'assistant' : message.role,
    content: message.content,
  };
}
