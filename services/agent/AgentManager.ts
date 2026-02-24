/**
 * AgentManager 协调层
 *
 * 负责协调各 Agent 服务的触发：
 * - 对话计数器管理
 * - 记忆分析（每20轮触发）
 * - 人格更新（每轮触发）
 * - 情绪分析（每100轮触发）
 * - 摘要生成（每50轮触发）
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadConfig } from '../ai';
import { analyzeAndSaveEmotion } from '../emotion-analysis';
import {
  processImportantInfoInConversation,
  incrementConversationCount,
  shouldPerformSelfReflection,
  performSelfReflection,
} from '../self-improvement';
import { generateSummarySimple, type SummaryResult } from '../summarizer';
import { Message } from '@/lib/chat';

// ==================== 触发阈值配置 ====================

export const AGENT_TRIGGER_THRESHOLDS = {
  /** 记忆分析触发轮数 */
  MEMORY_ANALYSIS_INTERVAL: 20,
  /** 情绪分析触发轮数 */
  EMOTION_ANALYSIS_INTERVAL: 100,
  /** 摘要生成触发轮数 */
  SUMMARY_INTERVAL: 50,
  /** 自我反省触发轮数 */
  SELF_REFLECTION_INTERVAL: 20,
};

// ==================== 计数器存储键 ====================

const COUNTER_STORAGE_KEY = 'agent_manager_counter';
const LAST_SUMMARY_STORAGE_KEY = 'agent_last_summary';

// ==================== 类型定义 ====================

/** Agent 触发结果 */
export interface AgentTriggerResult {
  /** 是否有任何操作被执行 */
  triggered: boolean;
  /** 触发的操作类型 */
  actions: AgentActionType[];
  /** 各操作的结果 */
  results: Record<AgentActionType, AgentActionResult>;
}

/** Agent 操作类型 */
export type AgentActionType =
  | 'personality_update'
  | 'memory_analysis'
  | 'emotion_analysis'
  | 'summary_generation'
  | 'self_reflection';

/** 单个操作的结果 */
export interface AgentActionResult {
  success: boolean;
  error?: string;
  data?: unknown;
}

/** AgentManager 配置 */
export interface AgentManagerConfig {
  /** 记忆分析触发间隔 */
  memoryAnalysisInterval: number;
  /** 情绪分析触发间隔 */
  emotionAnalysisInterval: number;
  /** 摘要生成间隔 */
  summaryInterval: number;
  /** 自我反省间隔 */
  selfReflectionInterval: number;
  /** 是否启用自动摘要 */
  enableAutoSummary: boolean;
  /** 是否启用自我反省 */
  enableSelfReflection: boolean;
}

// ==================== 默认配置 ====================

const DEFAULT_CONFIG: AgentManagerConfig = {
  memoryAnalysisInterval: AGENT_TRIGGER_THRESHOLDS.MEMORY_ANALYSIS_INTERVAL,
  emotionAnalysisInterval: AGENT_TRIGGER_THRESHOLDS.EMOTION_ANALYSIS_INTERVAL,
  summaryInterval: AGENT_TRIGGER_THRESHOLDS.SUMMARY_INTERVAL,
  selfReflectionInterval: AGENT_TRIGGER_THRESHOLDS.SELF_REFLECTION_INTERVAL,
  enableAutoSummary: true,
  enableSelfReflection: true,
};

// ==================== AgentManager 类 ====================

/**
 * AgentManager 协调器
 * 负责在对话过程中协调各 Agent 服务的触发
 */
export class AgentManager {
  private config: AgentManagerConfig;
  private conversationCount: number = 0;

  constructor(config: Partial<AgentManagerConfig> = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
    };
  }

  /**
   * 初始化 AgentManager
   * 加载保存的计数器状态
   */
  async initialize(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(COUNTER_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.conversationCount = data.conversationCount || 0;
      }
    } catch (error) {
      console.error('[AgentManager] 初始化失败:', error);
      this.conversationCount = 0;
    }
  }

  /**
   * 获取当前对话计数
   */
  getConversationCount(): number {
    return this.conversationCount;
  }

  /**
   * 重置对话计数
   */
  async resetConversationCount(): Promise<void> {
    this.conversationCount = 0;
    await this.saveState();
  }

  /**
   * 保存当前状态
   */
  private async saveState(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        COUNTER_STORAGE_KEY,
        JSON.stringify({
          conversationCount: this.conversationCount,
          lastUpdate: new Date().toISOString(),
        })
      );
    } catch (error) {
      console.error('[AgentManager] 保存状态失败:', error);
    }
  }

  /**
   * 处理单轮对话后的 Agent 协调
   * 在每次 AI 响应后调用此方法
   *
   * @param userMessage 用户消息
   * @param aiMessage AI 响应消息
   * @param conversationId 会话ID
   * @param recentMessages 最近的消息列表（用于摘要生成）
   * @returns 触发结果
   */
  async processRound(
    userMessage: string,
    aiMessage: string,
    conversationId: string,
    recentMessages: Message[] = []
  ): Promise<AgentTriggerResult> {
    // 增加对话计数
    this.conversationCount++;
    await this.saveState();

    // 收集所有需要执行的操作
    const actions: AgentActionType[] = [];
    const results: Record<AgentActionType, AgentActionResult> = {} as Record<AgentActionType, AgentActionResult>;

    // 1. 人格更新（每轮触发）
    actions.push('personality_update');
    results.personality_update = await this.handlePersonalityUpdate(userMessage, aiMessage);

    // 2. 记忆分析（每20轮触发）
    if (this.conversationCount % this.config.memoryAnalysisInterval === 0) {
      actions.push('memory_analysis');
      results.memory_analysis = await this.handleMemoryAnalysis(userMessage, aiMessage);
    }

    // 3. 情绪分析（每100轮触发）
    if (this.conversationCount % this.config.emotionAnalysisInterval === 0) {
      actions.push('emotion_analysis');
      results.emotion_analysis = await this.handleEmotionAnalysis(userMessage, conversationId);
    }

    // 4. 摘要生成（每50轮触发）
    if (
      this.config.enableAutoSummary &&
      this.conversationCount % this.config.summaryInterval === 0 &&
      recentMessages.length > 0
    ) {
      actions.push('summary_generation');
      results.summary_generation = await this.handleSummaryGeneration(recentMessages);
    }

    // 5. 自我反省（每20轮触发）
    if (
      this.config.enableSelfReflection &&
      this.conversationCount % this.config.selfReflectionInterval === 0
    ) {
      actions.push('self_reflection');
      results.self_reflection = await this.handleSelfReflection();
    }

    return {
      triggered: actions.length > 0,
      actions,
      results,
    };
  }

  // ==================== 处理器方法 ====================

  /**
   * 处理人格更新
   */
  private async handlePersonalityUpdate(
    userMessage: string,
    aiMessage: string
  ): Promise<AgentActionResult> {
    try {
      const result = await processImportantInfoInConversation(userMessage, aiMessage);

      // 更新会话计数（用于自我反省）
      await incrementConversationCount();

      return {
        success: true,
        data: {
          detected: result.detected,
          importance: result.importance,
          updated: result.updated,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '人格更新失败',
      };
    }
  }

  /**
   * 处理记忆分析
   */
  private async handleMemoryAnalysis(
    userMessage: string,
    aiMessage: string
  ): Promise<AgentActionResult> {
    try {
      // 导入记忆服务
      const { analyzeConversationWithAI } = await import('../memory');

      // 分析对话并提取记忆
      const result = await analyzeConversationWithAI(
        await loadConfig(),
        userMessage,
        aiMessage
      );

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '记忆分析失败',
      };
    }
  }

  /**
   * 处理情绪分析
   */
  private async handleEmotionAnalysis(
    message: string,
    conversationId: string
  ): Promise<AgentActionResult> {
    try {
      const messageId = `emotion_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const result = await analyzeAndSaveEmotion(message, conversationId, messageId);

      return {
        success: !!result,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '情绪分析失败',
      };
    }
  }

  /**
   * 处理摘要生成
   */
  private async handleSummaryGeneration(
    messages: Message[]
  ): Promise<AgentActionResult> {
    try {
      const config = await loadConfig();
      const result = await generateSummarySimple(config, messages);

      // 保存最近摘要
      await this.saveLastSummary(result);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '摘要生成失败',
      };
    }
  }

  /**
   * 处理自我反省
   */
  private async handleSelfReflection(): Promise<AgentActionResult> {
    try {
      // 检查是否应该进行自我反省
      const shouldReflect = await shouldPerformSelfReflection();

      if (!shouldReflect) {
        return {
          success: true,
          data: { performed: false, reason: 'not_required' },
        };
      }

      const config = await loadConfig();
      const result = await performSelfReflection(config);

      return {
        success: result.success,
        data: result.reflection,
        error: result.error,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '自我反省失败',
      };
    }
  }

  // ==================== 辅助方法 ====================

  /**
   * 保存最近摘要
   */
  private async saveLastSummary(summary: SummaryResult): Promise<void> {
    try {
      await AsyncStorage.setItem(
        LAST_SUMMARY_STORAGE_KEY,
        JSON.stringify({
          summary: summary.summary,
          messageCount: summary.messageCount,
          generatedAt: summary.generatedAt.toISOString(),
        })
      );
    } catch (error) {
      console.error('[AgentManager] 保存摘要失败:', error);
    }
  }

  /**
   * 获取最近摘要
   */
  async getLastSummary(): Promise<SummaryResult | null> {
    try {
      const stored = await AsyncStorage.getItem(LAST_SUMMARY_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        return {
          summary: data.summary,
          messageCount: data.messageCount,
          generatedAt: new Date(data.generatedAt),
        };
      }
    } catch (error) {
      console.error('[AgentManager] 获取摘要失败:', error);
    }
    return null;
  }

  /**
   * 获取管理器状态
   */
  getStatus(): {
    conversationCount: number;
    config: AgentManagerConfig;
    nextTriggers: {
      memoryAnalysis: number;
      emotionAnalysis: number;
      summaryGeneration: number;
      selfReflection: number;
    };
  } {
    return {
      conversationCount: this.conversationCount,
      config: this.config,
      nextTriggers: {
        memoryAnalysis: this.config.memoryAnalysisInterval - (this.conversationCount % this.config.memoryAnalysisInterval),
        emotionAnalysis: this.config.emotionAnalysisInterval - (this.conversationCount % this.config.emotionAnalysisInterval),
        summaryGeneration: this.config.summaryInterval - (this.conversationCount % this.config.summaryInterval),
        selfReflection: this.config.selfReflectionInterval - (this.conversationCount % this.config.selfReflectionInterval),
      },
    };
  }
}

// ==================== 便捷函数 ====================

// 全局 AgentManager 实例
let agentManagerInstance: AgentManager | null = null;

/**
 * 获取 AgentManager 单例实例
 */
export function getAgentManager(config?: Partial<AgentManagerConfig>): AgentManager {
  if (!agentManagerInstance) {
    agentManagerInstance = new AgentManager(config);
  }
  return agentManagerInstance;
}

/**
 * 初始化全局 AgentManager
 */
export async function initializeAgentManager(config?: Partial<AgentManagerConfig>): Promise<AgentManager> {
  const manager = getAgentManager(config);
  await manager.initialize();
  return manager;
}

/**
 * 处理对话轮次（快捷函数）
 */
export async function processConversationRound(
  userMessage: string,
  aiMessage: string,
  conversationId: string,
  recentMessages: Message[] = []
): Promise<AgentTriggerResult> {
  const manager = getAgentManager();
  await manager.initialize();
  return manager.processRound(userMessage, aiMessage, conversationId, recentMessages);
}

/**
 * 重置对话计数
 */
export async function resetAgentCounter(): Promise<void> {
  const manager = getAgentManager();
  await manager.initialize();
  await manager.resetConversationCount();
}

/**
 * 获取当前对话计数
 */
export async function getConversationCount(): Promise<number> {
  const manager = getAgentManager();
  await manager.initialize();
  return manager.getConversationCount();
}
