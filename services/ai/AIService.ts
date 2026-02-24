/**
 * AI 统一服务入口
 *
 * 提供：
 * - Provider 创建
 * - 配置管理
 * - 流式/非流式消息发送
 * - 工具调用支持
 */

import { createOpenAI } from '@ai-sdk/openai';
import {
  generateText,
  NoObjectGeneratedError,
  streamText,
  stepCountIs,
} from 'ai';
import type { ToolChoice } from 'ai';
import { APICallError } from '@ai-sdk/provider';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { fetch as expoFetch, FetchRequestInit } from 'expo/fetch';
import type { AIConfig, ProviderType } from './types';

// ==================== 类型导出 ====================

export type { AIConfig, ProviderType } from './types';

// ==================== 常量定义 ====================

const CONFIG_KEY = 'ai_config';

// ==================== Provider 创建 ====================

/**
 * 创建 OpenAI 兼容的 Provider
 */
export function createProvider(config: AIConfig) {
  return createOpenAI({
    baseURL: `${config.apiEndpoint}/v1`,
    apiKey: config.apiKey,
    fetch: (input, init) => {
      return expoFetch(input as string, init as FetchRequestInit);
    },
  });
}

// ==================== 配置管理 ====================

/**
 * 从环境变量获取 API Key
 */
function getEnvAPIKey(): string | undefined {
  const extra = Constants.expoConfig?.extra;
  if (extra?.SILICONFLOW_API_KEY) {
    return extra.SILICONFLOW_API_KEY;
  }
  if (process.env.SILICONFLOW_API_KEY) {
    return process.env.SILICONFLOW_API_KEY;
  }
  return undefined;
}

/**
 * 保存配置到安全存储
 */
export async function saveConfig(config: AIConfig): Promise<void> {
  try {
    const configToStore = {
      ...config,
      apiKey: config.apiKey || '',
    };
    await SecureStore.setItemAsync(CONFIG_KEY, JSON.stringify(configToStore));
  } catch (error) {
    console.error('Failed to save config:', error);
    throw error;
  }
}

/**
 * 从安全存储加载配置
 */
export async function loadConfig(): Promise<AIConfig> {
  try {
    const stored = await SecureStore.getItemAsync(CONFIG_KEY);
    if (stored) {
      const config = JSON.parse(stored) as AIConfig;
      if (!config.apiKey) {
        const envKey = getEnvAPIKey();
        if (envKey) {
          return { ...config, apiKey: envKey };
        }
        return { ...config };
      }
      // 确保 provider 字段存在
      if (!config.provider) {
        config.provider = 'siliconflow';
      }
      return config;
    }
    const envKey = getEnvAPIKey();
    if (envKey) {
      return { ...getDefaultConfig(), apiKey: envKey };
    }
    return getDefaultConfig();
  } catch (error) {
    console.error('Failed to load config:', error);
    return getDefaultConfig();
  }
}

/**
 * 获取默认配置
 */
export function getDefaultConfig(): AIConfig {
  return {
    provider: 'siliconflow',
    apiEndpoint: 'https://api.siliconflow.cn',
    model: 'deepseek-ai/DeepSeek-V3',
    streaming: true,
    displayMarkdown: true,
    codeHighlighting: true,
  };
}

// ==================== 错误处理 ====================

/**
 * AI 错误类
 */
export class AIError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number,
    public responseBody?: string
  ) {
    super(message);
    this.name = 'AIError';
  }
}

/**
 * 解析 AI SDK 错误
 */
export function parseAIError(error: unknown): AIError {
  if (APICallError.isInstance(error)) {
    const apiError = error as unknown as { message?: string; statusCode?: number; responseBody?: string };
    return new AIError(
      apiError.message || 'AI API 调用失败',
      'API_ERROR',
      apiError.statusCode,
      apiError.responseBody
    );
  }

  // 通用错误
  return new AIError(error instanceof Error ? error.message : '未知错误');
}

// ==================== 消息格式化 ====================

/**
 * 转换消息格式
 */
export function formatMessages(messages: { role: string; content: string }[]) {
  return messages.map((msg) => ({
    role: msg.role === 'ai' ? 'assistant' : msg.role as 'user' | 'assistant' | 'system' | 'tool',
    content: msg.content,
  })) as any;
}

// ==================== 流式消息发送 ====================

/**
 * 推理内容回调类型
 */
export type ReasoningCallback = (reasoning: string) => void;

/**
 * 流式发送消息
 */
export async function* sendMessageStream(
  config: AIConfig,
  messages: { role: string; content: string }[],
  onReasoning?: ReasoningCallback
): AsyncGenerator<string> {
  if (!config.apiKey) {
    throw new AIError('API Key 未配置', 'NO_API_KEY', 401);
  }

  const provider = createProvider(config);

  console.log('=== AI Request ===');
  console.log('Endpoint:', `${config.apiEndpoint}/v1`);
  console.log('Model:', config.model);

  const result = streamText({
    model: provider.chat(config.model),
    messages: formatMessages(messages),
    onError: (error) => {
      console.log('=== Stream Error Callback ===');
      console.log('Error type:', typeof error);
      console.log('Error:', error);
    },
  });
  let accumulatedText = '';

  try {
    for await (const chunk of result.textStream) {
      accumulatedText += chunk;
      yield chunk;
    }
    console.log('Stream completed, total length:', accumulatedText.length);
  } catch (error) {
    console.log('=== Stream Error Caught ===');
    console.log('Error type:', typeof error);
    console.log('Error:', error);

    if (APICallError.isInstance(error)) {
      const apiError = error as unknown as { message?: string; statusCode?: number; responseBody?: string };
      console.log('Status:', apiError.statusCode);
      console.log('Message:', apiError.message);
      console.log('Response Body:', apiError.responseBody);
    }

    // 如果有积累的文本，继续返回它
    if (accumulatedText) {
      console.log('Returning accumulated text, length:', accumulatedText.length);
      return;
    }

    // 没有积累的文本，抛出错误
    throw error;
  }
}

// ==================== 非流式消息发送 ====================

/**
 * 非流式发送消息（使用 generateText）
 */
export async function sendMessage(
  config: AIConfig,
  messages: { role: string; content: string }[]
): Promise<string> {
  if (!config.apiKey) {
    throw new AIError('API Key 未配置', 'NO_API_KEY', 401);
  }

  const provider = createProvider(config);

  const result = await generateText({
    model: provider.chat(config.model),
    messages: formatMessages(messages),
  });

  return result.text;
}

// ==================== 配置验证 ====================

/**
 * 验证 API 配置是否有效
 */
export async function validateConfig(config: AIConfig): Promise<{ success: boolean; message: string }> {
  if (!config.apiKey?.trim()) {
    return { success: false, message: 'API Key 不能为空' };
  }

  if (!config.apiEndpoint?.trim()) {
    return { success: false, message: 'API 端点不能为空' };
  }

  const provider = createOpenAI({
    baseURL: `${config.apiEndpoint}/v1`,
    apiKey: config.apiKey,
    fetch: (input, init) => {
      return expoFetch(input as string, init as FetchRequestInit);
    },
  });

  try {
    const result = await generateText({
      model: provider.chat(config.model),
      prompt: '你好',
    });

    const text = result.text;
    console.log('验证响应:', text);

    return { success: true, message: `验证成功! 模型响应正常` };
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      console.log('NoObjectGeneratedError');
      console.log('Cause:', error.cause);
      console.log('Text:', error.text);
      console.log('Response:', error.response);
      console.log('Usage:', error.usage);
      console.log('Finish Reason:', error.finishReason);
    }

    return { success: false, message: `验证失败: ${error instanceof Error ? error.message : '未知错误'}` };
  }
}

// ==================== 流式发送消息（支持工具调用） ====================

/**
 * 流式发送消息（支持工具调用）
 * 使用 createTools() 格式 + stopWhen 自动处理多步骤调用
 */
export async function* sendMessageStreamWithTools(
  config: AIConfig,
  messages: { role: string; content: string }[],
  forceToolName?: string,
  maxSteps: number = 10,
  onReasoning?: (reasoning: string) => void
): AsyncGenerator<string> {
  if (!config.apiKey) {
    throw new AIError('API Key 未配置', 'NO_API_KEY', 401);
  }

  const provider = createProvider(config);
  const { createTools } = await import('./tools');

  console.log('=== AI Request (with tools) ===');
  console.log('Endpoint:', `${config.apiEndpoint}/v1`);
  console.log('Model:', config.model);
  console.log('Max steps:', maxSteps);

  // 格式化消息
  const formattedMessages = formatMessages(messages);

  let accumulatedText = '';

  try {
    const tools = createTools();

    // 如果指定了强制工具，使用 toolChoice 强制模型调用该工具
    const toolChoice = forceToolName
      ? { type: 'tool' as const, toolName: forceToolName }
      : undefined;

    const result = streamText({
      model: provider.chat(config.model),
      messages: formattedMessages,
      tools,
      toolChoice: toolChoice as any,
      stopWhen: stepCountIs(maxSteps),
    });

    // 收集文本流
    for await (const chunk of result.textStream) {
      accumulatedText += chunk;
      yield chunk;
    }

    // 检查 finishReason
    const finishReason = await result.finishReason;
    console.log('[Tool] Finish reason:', finishReason);

    console.log('Stream completed, total length:', accumulatedText.length);
  } catch (error) {
    console.log('=== Stream Error Caught ===');
    console.log('Error:', error);

    // 如果有积累的文本，继续返回它
    if (accumulatedText) {
      console.log('Returning accumulated text, length:', accumulatedText.length);
      return;
    }

    throw error;
  }
}

// ==================== 重新导出 ====================

// 从 types 导出
export * from './types';

// 从 prompts 导出
export * from './prompts';

// 从 tools 导出
export * from './tools';
