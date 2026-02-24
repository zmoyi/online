/**
 * 对话式引导模块
 *
 * 管理首次引导的状态：
 * - 检查 BOOTSTRAP.md 是否存在来判断是否需要引导
 * - 引导完成后删除 BOOTSTRAP.md
 */

import * as SecureStore from 'expo-secure-store';
import { checkBootstrapExists } from './workspace';

// 引导状态存储键
const ONBOARDING_COMPLETED_KEY = 'onboarding_completed';
const ONBOARDING_DATA_KEY = 'onboarding_data';

// 引导步骤枚举
export type OnboardingStep =
  | 'none'         // 无需引导
  | 'name'         // 步骤一：问名字
  | 'personality'  // 步骤二：问性格
  | 'relationship' // 步骤三：问关系
  | 'completed';   // 引导完成

// 引导数据
export interface OnboardingData {
  userName: string;           // 用户名字
  aiName: string;              // AI名字
  personality: string;        // AI性格描述
  relationship: RelationshipType; // 关系类型
}

// 关系类型
export type RelationshipType = 'friend' | 'companion' | 'lover';

/**
 * 检查引导是否已完成
 *
 * 逻辑：
 * - 如果 BOOTSTRAP.md 存在，说明需要引导（返回 false）
 * - 如果 BOOTSTRAP.md 不存在，说明已经完成引导（返回 true）
 */
export async function isOnboardingCompleted(): Promise<boolean> {
  try {
    // 检查 BOOTSTRAP.md 是否存在
    const bootstrapExists = await checkBootstrapExists();

    // 如果引导文件不存在，说明已经完成引导
    if (!bootstrapExists) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Failed to check onboarding status:', error);
    // 出错时默认已完成引导
    return true;
  }
}

/**
 * 标记引导已完成
 *
 * 这个函数不再实际使用，因为引导状态通过 BOOTSTRAP.md 是否存在来判断
 * 保留此函数仅用于 API 兼容性
 */
export async function setOnboardingCompleted(): Promise<void> {
  // 不再需要标记，因为通过文件是否存在来判断
  // 实际删除 BOOTSTRAP.md 的操作在 chats.ts 中完成
}

/**
 * 获取当前引导步骤
 * @deprecated 此函数已废弃，引导通过 BOOTSTRAP.md 文件是否存在来判断
 */
export async function getOnboardingStep(): Promise<string> {
  return 'completed';
}

/**
 * 设置当前引导步骤
 * @deprecated 此函数已废弃
 */
export async function setOnboardingStep(_step: string): Promise<void> {
  // 不再需要
}

/**
 * 获取引导数据
 */
export async function getOnboardingData(): Promise<OnboardingData | null> {
  try {
    const data = await SecureStore.getItemAsync(ONBOARDING_DATA_KEY);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to get onboarding data:', error);
    return null;
  }
}

/**
 * 保存引导数据
 */
export async function saveOnboardingData(data: OnboardingData): Promise<void> {
  try {
    await SecureStore.setItemAsync(ONBOARDING_DATA_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save onboarding data:', error);
  }
}

/**
 * 获取引导问题的提示文本
 * @deprecated 此函数已废弃
 */
export function getOnboardingQuestion(): string {
  return '';
}

/**
 * 重置引导状态（用于调试或重新引导）
 *
 * 注意：重新引导需要手动重新创建 BOOTSTRAP.md 文件
 */
export async function resetOnboarding(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(ONBOARDING_COMPLETED_KEY);
    await SecureStore.deleteItemAsync(ONBOARDING_DATA_KEY);
  } catch (error) {
    console.error('Failed to reset onboarding:', error);
  }
}
