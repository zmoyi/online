/**
 * 遗忘曲线服务
 *
 * 实现基于艾宾浩斯遗忘曲线的动态记忆衰减机制
 * 算法：R = e^(-t/S)，其中 S 为半衰期
 */

import { generateText, Output } from 'ai';
import { z } from 'zod/v4';
import { loadConfig, createProvider, type AIConfig } from '../ai/AIService';
import { getAllMemories, type MemoryItem } from '../memory';

// ==================== 常量定义 ====================

/** 默认半衰期（天） */
export const DEFAULT_HALF_LIFE_DAYS = 30;

/** 遗忘阈值 - 权重低于此值时触发遗忘判断 */
export const FORGETTING_THRESHOLD = 0.1;

/** 遗忘检查触发频率（对话轮数） */
export const FORGETTING_CHECK_INTERVAL = 20;

/** 恢复权重 - 判断保留后恢复到的权重值 */
export const RESTORE_WEIGHT = 0.5;

// ==================== 类型定义 ====================

/** 记忆访问记录 */
export interface MemoryAccessRecord {
  id: string;
  metaId: string;
  accessCount: number;
  lastAccessed: Date;
  weight: number;
}

/** 衰减后的记忆项 */
export interface DecayedMemory extends MemoryItem {
  ageInDays: number;
  decayWeight: number;
  finalScore: number;
}

/** 遗忘判断结果 */
export interface ForgettingDecision {
  memoryId: string;
  shouldForget: boolean;
  reason: string;
  restoreWeight?: number;
}

// ==================== 遗忘曲线算法 ====================

/**
 * 计算衰减系数 λ
 * λ = ln(2) / 半衰期
 *
 * @param halfLifeDays 半衰期（天）
 * @returns 衰减系数
 */
export function calculateDecayConstant(halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS): number {
  return Math.log(2) / halfLifeDays;
}

/**
 * 计算衰减后的权重
 * R = e^(-λ × t) = e^(-t/S)
 *
 * @param originalWeight 原始权重（0-1）
 * @param ageInDays 记忆年龄（天）
 * @param halfLifeDays 半衰期（天）
 * @returns 衰减后的权重
 */
export function applyTemporalDecay(
  originalWeight: number,
  ageInDays: number,
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS
): number {
  if (ageInDays < 0) {
    throw new Error('ageInDays 不能为负数');
  }

  const lambda = calculateDecayConstant(halfLifeDays);
  const decayedWeight = originalWeight * Math.exp(-lambda * ageInDays);

  // 确保返回值在合理范围内
  return Math.max(0, Math.min(1, decayedWeight));
}

/**
 * 计算记忆年龄（天）
 *
 * @param createdAt 记忆创建时间
 * @returns 年龄（天）
 */
export function calculateMemoryAge(createdAt: string | Date): number {
  const created = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const now = new Date();

  // 计算时间差（毫秒）
  const timeDiff = now.getTime() - created.getTime();

  // 转换为天数
  return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
}

/**
 * 获取衰减权重表
 * 用于展示不同年龄的记忆对应的衰减权重
 *
 * @param halfLifeDays 半衰期（天）
 * @returns 年龄到权重的映射
 */
export function getDecayWeightTable(halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS): { age: number; weight: number }[] {
  const ages = [0, 7, 14, 21, 30, 60, 90, 180, 365];
  return ages.map(age => ({
    age,
    weight: applyTemporalDecay(1.0, age, halfLifeDays),
  }));
}

// ==================== 记忆权重管理 ====================

/**
 * 存储记忆权重（内存缓存 + 持久化）
 * 实际项目中可以使用 expo-sqlite 存储
 */

// 内存缓存
const memoryWeightsCache: Map<string, number> = new Map();
const memoryAccessCache: Map<string, { accessCount: number; lastAccessed: Date }> = new Map();

/**
 * 获取记忆权重
 *
 * @param memoryId 记忆ID
 * @returns 当前权重（0-1）
 */
export function getMemoryWeight(memoryId: string): number {
  return memoryWeightsCache.get(memoryId) ?? 1.0;
}

/**
 * 设置记忆权重
 *
 * @param memoryId 记忆ID
 * @param weight 权重（0-1）
 */
export function setMemoryWeight(memoryId: string, weight: number): void {
  memoryWeightsCache.set(memoryId, Math.max(0, Math.min(1, weight)));
}

/**
 * 更新记忆访问记录
 *
 * @param memoryId 记忆ID
 */
export function recordMemoryAccess(memoryId: string): void {
  const now = new Date();
  const existing = memoryAccessCache.get(memoryId);

  if (existing) {
    existing.accessCount++;
    existing.lastAccessed = now;
    // 每次访问稍微增加权重
    const currentWeight = getMemoryWeight(memoryId);
    setMemoryWeight(memoryId, Math.min(1, currentWeight + 0.05));
  } else {
    memoryAccessCache.set(memoryId, { accessCount: 1, lastAccessed: now });
    setMemoryWeight(memoryId, 1.0);
  }
}

/**
 * 获取记忆访问记录
 */
export function getMemoryAccessRecord(memoryId: string): { accessCount: number; lastAccessed: Date } | undefined {
  return memoryAccessCache.get(memoryId);
}

// ==================== 衰减计算 ====================

/**
 * 对记忆列表应用时间衰减
 *
 * @param memories 记忆列表
 * @param halfLifeDays 半衰期（天）
 * @returns 衰减后的记忆列表
 */
export function applyDecayToMemories(
  memories: MemoryItem[],
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS
): DecayedMemory[] {
  return memories.map(memory => {
    const ageInDays = calculateMemoryAge(memory.createdAt);
    const decayWeight = applyTemporalDecay(1.0, ageInDays, halfLifeDays);
    const finalScore = memory.importance * decayWeight;

    return {
      ...memory,
      ageInDays,
      decayWeight,
      finalScore,
    };
  });
}

/**
 * 获取需要遗忘判断的记忆列表
 * 筛选权重低于阈值的记忆
 *
 * @param memories 记忆列表
 * @param threshold 遗忘阈值
 * @returns 需要判断的记忆列表
 */
export function getMemoriesNeedingForgettingCheck(
  memories: MemoryItem[],
  threshold: number = FORGETTING_THRESHOLD
): DecayedMemory[] {
  const decayedMemories = applyDecayToMemories(memories);

  return decayedMemories.filter(m => m.decayWeight < threshold);
}

// ==================== AI 遗忘判断 ====================

/**
 * 构建遗忘判断的提示词
 */
function buildForgettingDecisionPrompt(memory: DecayedMemory): string {
  return `你是一个记忆管理助手。你的任务是判断某些记忆是否应该被遗忘。

## 记忆信息
- 内容: ${memory.content}
- 类型: ${memory.type}
- 重要性: ${Math.round(memory.importance * 100)}%
- 创建时间: ${memory.createdAt}
- 记忆年龄: ${memory.ageInDays} 天
- 当前衰减权重: ${(memory.decayWeight * 100).toFixed(1)}%
- 最终得分: ${(memory.finalScore * 100).toFixed(1)}%

## 判断标准
这条记忆已经很久没有被提及了（${memory.ageInDays}天），根据遗忘曲线，其权重已经降低到${(memory.decayWeight * 100).toFixed(1)}%。

请判断这条记忆是否应该被遗忘：

请返回JSON格式：
{
  "shouldForget": true/false,
  "reason": "判断理由（50字以内）",
  "restoreWeight": 0.0-1.0（如果shouldForget为false，指定恢复到的权重值）
}

## 判断原则
- shouldForget: 只有当这条记忆确实不再重要、可能已经过时、或对关系没有价值时才为true
- 如果用户可能仍然关心这个信息，或者这是一个有意义的回忆，即使权重很低也应该保留
- 优先选择保留，特别是对于重要的人际关系、用户明确要求记住的信息`;

}

/**
 * 使用AI判断是否遗忘
 *
 * @param config AI配置
 * @param memory 记忆项
 * @returns 遗忘判断结果
 */
export async function decideForgettingWithAI(
  config: AIConfig,
  memory: DecayedMemory
): Promise<ForgettingDecision> {
  try {
    const provider = createProvider(config);
    const prompt = buildForgettingDecisionPrompt(memory);

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          shouldForget: z.boolean(),
          reason: z.string(),
          restoreWeight: z.number().optional(),
        }),
      }),
    });

    const parsed = result.output;
    console.log('[ForgettingCurve] AI判断:', memory.content.substring(0, 30), '- 遗忘:', parsed.shouldForget);

    return {
      memoryId: memory.content.substring(0, 30), // 使用内容摘要作为ID
      shouldForget: parsed.shouldForget,
      reason: parsed.reason,
      restoreWeight: parsed.restoreWeight,
    };
  } catch (error) {
    console.error('[ForgettingCurve] AI判断失败:', error);
    // AI判断失败时默认保留
    return {
      memoryId: memory.content.substring(0, 30),
      shouldForget: false,
      reason: 'AI判断失败，默认保留',
    };
  }
}

// ==================== 遗忘流程 ====================

/**
 * 执行遗忘流程
 *
 * @param memories 记忆列表
 * @param config AI配置
 * @returns 遗忘处理结果
 */
export async function processForgetting(
  memories: MemoryItem[],
  config?: AIConfig
): Promise<{
  processed: number;
  forgotten: number;
  preserved: number;
  decisions: ForgettingDecision[];
}> {
  // 获取需要判断的记忆
  const memoriesToCheck = getMemoriesNeedingForgettingCheck(memories);

  if (memoriesToCheck.length === 0) {
    return {
      processed: 0,
      forgotten: 0,
      preserved: 0,
      decisions: [],
    };
  }

  console.log('[ForgettingCurve] 需要判断的记忆数量:', memoriesToCheck.length);

  // 加载AI配置
  const aiConfig = config || await loadConfig();

  const decisions: ForgettingDecision[] = [];
  let forgotten = 0;
  let preserved = 0;

  for (const memory of memoriesToCheck) {
    const decision = await decideForgettingWithAI(aiConfig, memory);
    decisions.push(decision);

    if (decision.shouldForget) {
      forgotten++;
      console.log('[ForgettingCurve] 遗忘记忆:', memory.content.substring(0, 30));
    } else {
      preserved++;
      // 恢复权重
      if (decision.restoreWeight !== undefined) {
        setMemoryWeight(memory.content.substring(0, 30), decision.restoreWeight);
      } else {
        setMemoryWeight(memory.content.substring(0, 30), RESTORE_WEIGHT);
      }
      console.log('[ForgettingCurve] 保留记忆:', memory.content.substring(0, 30), '恢复权重:', decision.restoreWeight || RESTORE_WEIGHT);
    }
  }

  return {
    processed: memoriesToCheck.length,
    forgotten,
    preserved,
    decisions,
  };
}

// ==================== 遗忘检查计数器 ====================

let forgettingCheckCounter = 0;

/**
 * 增加对话计数并检查是否需要触发遗忘检查
 *
 * @returns 是否触发遗忘检查
 */
export function shouldTriggerForgettingCheck(): boolean {
  forgettingCheckCounter++;

  if (forgettingCheckCounter >= FORGETTING_CHECK_INTERVAL) {
    forgettingCheckCounter = 0;
    return true;
  }

  return false;
}

/**
 * 获取当前对话计数
 */
export function getForgettingCheckCounter(): number {
  return forgettingCheckCounter;
}

/**
 * 重置对话计数
 */
export function resetForgettingCheckCounter(): void {
  forgettingCheckCounter = 0;
}

// ==================== 导出 ====================

// Re-export memory types and functions
export { getAllMemories, type MemoryItem } from '../memory';
