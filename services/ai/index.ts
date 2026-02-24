/**
 * AI 服务统一导出
 *
 * 使用方式：
 * import { sendMessage, loadConfig, createTools } from '@/services/ai';
 */

// 配置和Provider
export {
  loadConfig,
  saveConfig,
  getDefaultConfig,
  createProvider,
  validateConfig,
  parseAIError,
  AIError,
} from './AIService';

// 消息发送
export {
  sendMessageStream,
  sendMessage,
  formatMessages,
  type ReasoningCallback,
} from './AIService';

// 类型定义
export type {
  AIConfig,
  ProviderType,
  Provider,
  ModelInfo,
} from './types';

export {
  PROVIDERS,
  PROVIDER_MODELS,
  MODELS,
  getProviderById,
  getProviderModels,
} from './types';

// 提示词管理
export {
  SUMMARY_SYSTEM_PROMPT,
  buildSummaryPrompt,
  buildSummaryPromptWithTimeRange,
  buildMemoryAnalysisPrompt,
  buildMemoryDuplicateCheckPrompt,
  buildDailySummaryPrompt,
  buildTriggeredUpdatePrompt,
  buildSelfReflectionPrompt,
  buildMilestoneAnalysisPrompt,
  buildConversationSummaryPrompt,
  CONFIG_VALIDATION_PROMPT,
} from './prompts';

// 工具系统
export {
  createTools,
  createSimpleTools,
  getToolDescriptions,
  toolExecutors,
  executeReadFile,
  executeWriteFile,
  executeAppendFile,
  executeMemorySearch,
  executeMemoryGet,
  executeMemoryWrite,
  executeGetPersonality,
} from './tools';
