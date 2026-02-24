/**
 * AI 服务类型定义
 */

// ==================== 服务商类型 ====================

/** 服务商类型 */
export type ProviderType = 'siliconflow' | 'openai' | 'deepseek' | 'custom';

/** 服务商信息 */
export interface Provider {
  id: ProviderType;
  name: string;
  endpoint: string;
}

/** 模型信息 */
export interface ModelInfo {
  id: string;
  name: string;
  category: string;
  description: string;
}

// ==================== 预设数据 ====================

/** 预设服务商列表 */
export const PROVIDERS: Provider[] = [
  { id: 'siliconflow', name: '硅基流动', endpoint: 'https://api.siliconflow.cn' },
  { id: 'openai', name: 'OpenAI', endpoint: 'https://api.openai.com' },
  { id: 'deepseek', name: 'DeepSeek', endpoint: 'https://api.deepseek.com' },
  { id: 'custom', name: '自定义', endpoint: '' },
];

/** 按服务商分组的模型列表 */
export const PROVIDER_MODELS: Record<ProviderType, ModelInfo[]> = {
  siliconflow: [
    { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek V3', category: '推理', description: '强大的混合专家模型' },
    { id: 'deepseek-ai/DeepSeek-R1', name: 'DeepSeek R1', category: '推理', description: '推理能力强，适合数学和代码' },
    { id: 'deepseek-ai/DeepSeek-V2.5', name: 'DeepSeek V2.5', category: '推理', description: 'DeepSeek V2 升级版' },
    { id: 'Qwen/Qwen3-32B', name: 'Qwen3 32B', category: 'LLM', description: '阿里通义千问3代 32B' },
    { id: 'Qwen/Qwen3-8B', name: 'Qwen3 8B', category: 'LLM', description: '阿里通义千问3代 8B' },
    { id: 'Qwen/Qwen2.5-7B-Instruct', name: 'Qwen2.5 7B', category: 'LLM', description: '阿里通义千问2.5 7B' },
    { id: 'THUDM/GLM-4-9b-chat', name: 'GLM-4 9B', category: 'LLM', description: '智谱AI GLM-4' },
    { id: 'THUDM/glm-4-plus', name: 'GLM-4 Plus', category: 'LLM', description: '智谱AI GLM-4 Plus' },
  ],
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o', category: '最新', description: 'OpenAI 最新模型' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', category: '高性价比', description: 'OpenAI 高性价比模型' },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', category: '旧版', description: 'GPT-4 turbo 版本' },
  ],
  deepseek: [
    { id: 'deepseek-chat', name: 'DeepSeek Chat', category: '对话', description: 'DeepSeek 对话模型' },
    { id: 'deepseek-coder', name: 'DeepSeek Coder', category: '代码', description: 'DeepSeek 代码模型' },
  ],
  custom: [], // 自定义时用户手动输入模型 ID
};

/** 兼容旧版 MODELS */
export const MODELS = PROVIDER_MODELS.siliconflow;

// ==================== AI 配置接口 ====================

/** AI 配置接口（扩展版，包含 provider 字段） */
export interface AIConfig {
  provider: ProviderType;
  apiEndpoint: string;
  apiKey?: string;
  model: string;
  streaming: boolean;
  displayMarkdown: boolean;
  codeHighlighting: boolean;
}

// ==================== 辅助函数 ====================

/**
 * 获取服务商信息
 */
export function getProviderById(id: ProviderType): Provider | undefined {
  return PROVIDERS.find(p => p.id === id);
}

/**
 * 获取服务商对应的模型列表
 */
export function getProviderModels(provider: ProviderType): ModelInfo[] {
  return PROVIDER_MODELS[provider] || [];
}
