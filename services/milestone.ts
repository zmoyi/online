// ==================== 类型定义 ====================

// 里程碑类型
export type MilestoneType = 'first' | 'breakthrough' | 'achievement' | 'emotional' | 'memory' | 'growth';

// 里程碑来源
export type MilestoneSource = 'user' | 'ai';

// 里程碑类型
export interface Milestone {
  id: string;
  title: string;
  description: string;
  date: string; // 存储格式: YYYY-MM-DD
  emoji: string;
  createdAt: string; // ISO时间戳
  type?: MilestoneType; // 里程碑类型
  source?: MilestoneSource; // 来源：用户手动添加或AI自动生成
}

// 表单数据
export interface MilestoneFormData {
  title: string;
  description: string;
  date: string;
  emoji: string;
  type?: MilestoneType;
}

// AI分析结果
export interface MilestoneAnalysisResult {
  shouldCreate: boolean;
  milestone?: {
    title: string;
    description: string;
    type: MilestoneType;
    emoji: string;
  };
}
