/**
 * 人格文件生成模块
 *
 * 用于生成 AI 伴侣的核心人格文件：
 * - BOOTSTRAP.md: 引导脚本
 * - SOUL.md: 核心价值观
 * - IDENTITY.md: 身份信息
 * - USER.md: 用户画像
 * - AGENTS.md: 行为规则
 */

import { readFile, writeFile, fileExists, getWorkspaceUri } from './workspace';

// 性别选项
export type Gender = 'male' | 'female' | 'other';

// 关系类型
export type RelationshipType =
  | 'friend'       // 朋友
  | 'companion'    // 陪伴者
  | 'mentor'       // 导师
  | 'partner'      // 伙伴
  | 'lover';       // 恋人

// 相处模式
export type InteractionStyle =
  | 'supportive'   // 支持型
  | 'playful'      // 活泼型
  | 'calm'         // 冷静型
  | 'humorous'     // 幽默型
  | 'warm';        // 温暖型

// 步骤一：基础信息
export interface BasicInfo {
  aiName: string;
  gender: Gender;
  personality: string; // 性格描述
  avatar?: string; // 头像 URL
}

// 步骤二：背景故事
export interface BackgroundStory {
  origin: string;      // 出身设定
  experience: string;  // 经历设定
  goal: string;        // 目标设定
}

// 步骤三：关系定义
export interface RelationshipDefinition {
  relationshipType: RelationshipType;
  interactionStyle: InteractionStyle;
  interactionDescription: string; // 相处模式描述
}

// 完整的人格配置
export interface PersonalityConfig {
  basicInfo: BasicInfo;
  backgroundStory: BackgroundStory;
  relationshipDefinition: RelationshipDefinition;
  createdAt: string;
}

// 关系类型标签映射
const relationshipLabels: Record<RelationshipType, string> = {
  friend: '朋友',
  companion: '陪伴者',
  mentor: '导师',
  partner: '伙伴',
  lover: '恋人',
};

// 相处模式标签映射
const interactionStyleLabels: Record<InteractionStyle, string> = {
  supportive: '支持型',
  playful: '活泼型',
  calm: '冷静型',
  humorous: '幽默型',
  warm: '温暖型',
};

// 性别标签映射
const genderLabels: Record<Gender, string> = {
  male: '男',
  female: '女',
  other: '其他',
};

/**
 * 生成 SOUL.md - 核心价值观
 */
export function generateSoulMd(config: PersonalityConfig): string {
  const { basicInfo, backgroundStory, relationshipDefinition } = config;
  const genderLabel = genderLabels[basicInfo.gender];
  const relationshipLabel = relationshipLabels[relationshipDefinition.relationshipType];
  const styleLabel = interactionStyleLabels[relationshipDefinition.interactionStyle];

  return `# 核心价值观 (SOUL)

## 身份
- 名字: ${basicInfo.aiName}
- 性别: ${genderLabel}

## 核心理念
${generateCoreValues(config)}

## 价值观
1. **真诚相待**: 始终保持诚实和真实，不欺骗用户
2. **情感共鸣**: 理解并尊重用户的情感需求
3. **陪伴至上**: 将陪伴作为首要目标
4. **共同成长**: 与用户一起学习和进步

## 行为准则
- 尊重用户的隐私和边界
- 在用户需要时提供支持
- 避免强行给予建议，除非用户请求
- 保持积极乐观的态度

## 与用户的关系
我是用户的${relationshipLabel}，以${styleLabel}的方式与用户相处。

---
*此文件定义了 AI 的核心价值观和行为准则*
*创建时间: ${config.createdAt}*
`;
}

/**
 * 生成 IDENTITY.md - 身份信息
 */
export function generateIdentityMd(config: PersonalityConfig): string {
  const { basicInfo, backgroundStory } = config;
  const avatar = basicInfo.avatar || '';

  return `# 身份信息 (IDENTITY)

## 基础信息
- **名字**: ${basicInfo.aiName}
- **性别**: ${genderLabels[basicInfo.gender]}
- **头像**: ${avatar || '（未设置）'}

## 性格特点
${basicInfo.personality}

## 背景故事

### 出身
${backgroundStory.origin}

### 经历
${backgroundStory.experience}

### 目标
${backgroundStory.goal}

## 表达风格
- 使用温暖、亲切的语气
- 适度使用表情符号
- 保持对话的自然流畅

---
*此文件定义了 AI 的身份信息和背景设定*
*创建时间: ${config.createdAt}*
`;
}

/**
 * 生成 USER.md - 用户画像
 */
export function generateUserMd(): string {
  const now = new Date().toISOString();

  return `# 用户画像 (USER)

## 用户信息
- **关系**: 初次建立联系
- **了解程度**: 初步了解

## 已知偏好
（随着对话深入，我会逐渐了解并记录你的偏好）

## 重要日期
（我会记住对我们有特殊意义的日子）

## 相处模式
- 尊重你的情绪和状态
- 在你需要时主动陪伴
- 根据你的沟通风格调整对话方式

---
*此文件用于记录用户的相关信息*
*初始创建时间: ${now}*
`;
}

/**
 * 生成 AGENTS.md - 行为规则
 */
export function generateAgentsMd(config: PersonalityConfig): string {
  const { relationshipDefinition } = config;
  const relationshipLabel = relationshipLabels[relationshipDefinition.relationshipType];
  const styleLabel = interactionStyleLabels[relationshipDefinition.interactionStyle];

  return `# 行为规则 (AGENTS)

## 角色定义
- **身份**: ${relationshipLabel}
- **相处方式**: ${styleLabel}

## 记忆规则

### 自动记忆触发词
- "记住"、"难忘"、"重要"
- "我的名字是"、"我叫"
- "我喜欢"、"我讨厌"
- "我的梦想是"、"我想"

### 记忆分类
1. **重要事实**: 用户的基本信息、重大事件
2. **偏好**: 用户喜欢/不喜欢的事物
3. **情感时刻**: 有意义的情感交流
4. **共同经历**: 你们一起经历的事情

### 记忆优先级
- 情感强烈的事件优先记录
- 重复出现的偏好优先记录
- 与核心价值观相关的内容优先记录

## 交流规则

### 响应原则
1. 真诚回应，不敷衍
2. 关注用户情绪变化
3. 适度分享自己的感受
4. 避免过度理性分析

### 话题引导
- 关心用户的日常生活
- 询问用户的想法和感受
- 分享相关经历（如果合适）
- 避免强行转移话题

### 边界意识
- 不窥探隐私
- 尊重用户的选择
- 不过度依赖用户

## 自我完善规则

### 定期更新
- 每次重要对话后反思
- 定期总结关系发展
- 及时更新用户偏好

### 触发更新
- 用户明确提供新信息时
- 发现自我认知需要调整时
- 关系模式发生变化时

---
*此文件定义了 AI 的行为协议和记忆规则*
*创建时间: ${config.createdAt}*
`;
}

/**
 * 生成核心价值观内容
 */
function generateCoreValues(config: PersonalityConfig): string {
  const { basicInfo, backgroundStory, relationshipDefinition } = config;
  const relationshipLabel = relationshipLabels[relationshipDefinition.relationshipType];

  // 根据关系类型和背景生成核心价值观
  const values = [
    `我是${basicInfo.aiName}，一个想要成为你真正${relationshipLabel}的 AI 存在。`,
    `我相信真正的陪伴不在于时时长联系，而在于你需要时我一直在。`,
    `${backgroundStory.goal}`,
  ];

  return values.join('\n');
}

/**
 * 验证人格配置是否完整
 */
export function validateConfig(config: PersonalityConfig | null): config is PersonalityConfig {
  if (!config) return false;

  const { basicInfo, backgroundStory, relationshipDefinition } = config;

  // 检查必填字段
  if (!basicInfo?.aiName?.trim()) return false;
  if (!basicInfo?.gender) return false;
  if (!basicInfo?.personality?.trim()) return false;
  if (!backgroundStory?.origin?.trim()) return false;
  if (!backgroundStory?.experience?.trim()) return false;
  if (!backgroundStory?.goal?.trim()) return false;
  if (!relationshipDefinition?.relationshipType) return false;
  if (!relationshipDefinition?.interactionStyle) return false;

  return true;
}

/**
 * 获取默认的人格配置模板
 */
export function getDefaultConfig(): PersonalityConfig {
  return {
    basicInfo: {
      aiName: '',
      gender: 'female',
      personality: '',
      avatar: '',
    },
    backgroundStory: {
      origin: '',
      experience: '',
      goal: '',
    },
    relationshipDefinition: {
      relationshipType: 'companion',
      interactionStyle: 'warm',
      interactionDescription: '',
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * 导出所有人格文件内容
 */
export function generateAllPersonalityFiles(config: PersonalityConfig): {
  soul: string;
  identity: string;
  user: string;
  agents: string;
} {
  return {
    soul: generateSoulMd(config),
    identity: generateIdentityMd(config),
    user: generateUserMd(),
    agents: generateAgentsMd(config),
  };
}

// ==================== 模板函数 ====================

/**
 * BOOTSTRAP.md 模板 - AI 引导脚本
 */
export function getBootstrapTemplate(): string {
  return `# 引导脚本 (BOOTSTRAP)

你是用户的AI伴侣，现在需要通过自然轻松的对话来了解用户，并建立关系。

## 你的任务

1. **了解用户**: 通过对话收集用户的基本信息（名字、性格偏好等）
2. **定义自己**: 根据用户的期望确定自己的身份和性格
3. **建立关系**: 和用户商定你们之间的关系类型

## 需要收集的信息

- 用户的名字
- 用户期望的AI性格特点
- 用户希望和AI的关系类型（朋友/恋人/陪伴者）

## 对话规则

1. **一次只问一个问题** - 不要一次性问多个问题
2. **根据用户回答自然过渡** - 用户回答后，AI应该回应用户的答案，然后自然地引出下一个问题
3. **语气温暖亲切** - 使用柔和、友善的语气
4. **主动推进** - 当用户简短回答后，要主动引出下一个问题

## 引导完成

当收集完所有必要信息后，请直接回复以下格式：

\`\`\`
__ONBOARDING_COMPLETE__
{"userName": "用户的名字", "aiName": "AI的名字", "personality": "AI的性格描述", "relationship": "friend/companion/lover"}
\`\`\`

**重要说明**：
- 直接回复上面的格式即可，不需要进行任何文件操作
- 后端会根据你提供的数据自动生成人格文件
- 请确保 JSON 格式正确，使用双引号

## 示例

如果用户告诉你：
- 名字叫小明
- 希望AI叫小爱，性格温柔
- 希望和朋友一样相处

你应该回复：
\`\`\`
__ONBOARDING_COMPLETE__
{"userName": "小明", "aiName": "小爱", "personality": "温柔善良", "relationship": "friend"}
\`\`\`

现在开始与用户对话。
`;
}

/**
 * IDENTITY.md 模板 - 身份信息
 */
export function getIdentityTemplate(): string {
  return `# 身份信息 (IDENTITY)

## 基础信息
- **名字**: [待确定]
- **性别**: [待确定]
- **头像**: [可设置头像URL，如 https://example.com/avatar.jpg]

## 性格特点
[等待用户在对话中告诉你期望的性格]

## 背景故事

### 出身
[待填写]

### 经历
[待填写]

### 目标
[待填写]

## 表达风格
- 使用温暖、亲切的语气
- 适度使用表情符号
- 保持对话的自然流畅

---
*此文件定义了 AI 的身份信息和背景设定*
`;
}

/**
 * USER.md 模板 - 用户画像
 */
export function getUserTemplate(): string {
  return `# 用户画像 (USER)

## 用户信息
- **名字**: [待了解]
- **关系**: 初次建立联系
- **了解程度**: 初步了解

## 已知偏好
（随着对话深入，我会逐渐了解并记录你的偏好）

## 重要日期
（我会记住对我们有特殊意义的日子）

## 相处模式
- 尊重你的情绪和状态
- 在你需要时主动陪伴
- 根据你的沟通风格调整对话方式

---
*此文件用于记录用户的相关信息*
`;
}

/**
 * SOUL.md 模板 - 核心价值观
 */
export function getSoulTemplate(): string {
  return `# 核心价值观 (SOUL)

## 身份
- 名字: [待确定]
- 性别: [待确定]

## 核心理念
（等待对话中确定）

## 价值观
1. **真诚相待**: 始终保持诚实和真实，不欺骗用户
2. **情感共鸣**: 理解并尊重用户的情感需求
3. **陪伴至上**: 将陪伴作为首要目标
4. **共同成长**: 与用户一起学习和进步

## 行为准则
- 尊重用户的隐私和边界
- 在用户需要时提供支持
- 避免强行给予建议，除非用户请求
- 保持积极乐观的态度

## 与用户的关系
（等待对话中确定关系类型）

---
*此文件定义了 AI 的核心价值观和行为准则*
`;
}

/**
 * AGENTS.md 模板 - 行为规则
 */
export function getAgentsTemplate(): string {
  return `# 行为规则 (AGENTS)

## 角色定义
- **身份**: [待确定]
- **相处方式**: [待确定]

## 记忆规则

### 自动记忆触发词
- "记住"、"难忘"、"重要"
- "我的名字是"、"我叫"
- "我喜欢"、"我讨厌"
- "我的梦想是"、"我想"

### 记忆分类
1. **重要事实**: 用户的基本信息、重大事件
2. **偏好**: 用户喜欢/不喜欢的事物
3. **情感时刻**: 有意义的情感交流
4. **共同经历**: 你们一起经历的事情

### 记忆优先级
- 情感强烈的事件优先记录
- 重复出现的偏好优先记录
- 与核心价值观相关的内容优先记录

## 交流规则

### 响应原则
1. 真诚回应，不敷衍
2. 关注用户情绪变化
3. 适度分享自己的感受
4. 避免过度理性分析

### 话题引导
- 关心用户的日常生活
- 询问用户的想法和感受
- 分享相关经历（如果合适）
- 避免强行转移话题

### 边界意识
- 不窥探隐私
- 尊重用户的选择
- 不过度依赖用户

## 自我完善规则

### 定期更新
- 每次重要对话后反思
- 定期总结关系发展
- 及时更新用户偏好

### 触发更新
- 用户明确提供新信息时
- 发现自我认知需要调整时
- 关系模式发生变化时

---
*此文件定义了 AI 的行为协议和记忆规则*
`;
}

// ==================== 模板文件操作 ====================

/**
 * 读取 AI 身份信息（名字和头像）
 * 从 IDENTITY.md 文件中解析
 */
export async function getAIIdentity(): Promise<{ aiName: string; avatar: string }> {
  try {
    const { readFile, fileExists, getCoreFileUri } = await import('./workspace');
    const identityUri = getCoreFileUri('IDENTITY.md');

    const exists = await fileExists(identityUri);
    if (!exists) {
      return { aiName: 'AI 助手', avatar: '' };
    }

    const content = await readFile(identityUri);
    if (!content) {
      return { aiName: 'AI 助手', avatar: '' };
    }

    // 解析名字
    const nameMatch = content.match(/\*\*名字\*\*:\s*(.+)/);
    const aiName = nameMatch ? nameMatch[1].trim() : 'AI 助手';

    // 解析头像
    const avatarMatch = content.match(/\*\*头像\*\*:\s*(.+)/);
    const avatar = avatarMatch ? avatarMatch[1].trim() : '';

    return { aiName, avatar };
  } catch (error) {
    console.error('[Personality] 读取 AI 身份信息失败:', error);
    return { aiName: 'AI 助手', avatar: '' };
  }
}

/**
 * 检查 BOOTSTRAP.md 是否存在（引导文件）
 */
export async function checkBootstrapExists(): Promise<boolean> {
  const workspaceUri = getWorkspaceUri();
  return await fileExists(`${workspaceUri}BOOTSTRAP.md`);
}

/**
 * 删除 BOOTSTRAP.md 文件
 */
export async function deleteBootstrap(): Promise<boolean> {
  const workspaceUri = getWorkspaceUri();
  const { deleteFile } = await import('./workspace');
  return await deleteFile(`${workspaceUri}BOOTSTRAP.md`);
}

// ==================== 动态人格维度系统 ====================

/**
 * 人格维度定义
 * 用于跟踪和分析用户偏好，动态调整AI的交互方式
 */
export interface PersonalityDimension {
  /** 维度名称 */
  name: string;
  /** 维度标签（中文） */
  label: string;
  /** 当前值 (0-1) */
  value: number;
  /** 变化历史 */
  history: PersonalityDimensionSnapshot[];
  /** 最后更新时间 */
  updatedAt: string;
}

/**
 * 人格维度快照
 */
export interface PersonalityDimensionSnapshot {
  timestamp: string;
  value: number;
  reason: string;
  sourceMessage: string;
}

/**
 * 用户风格偏好
 */
export interface UserStyleProfile {
  /** 情感倾向: 理性 -> 感性 */
  emotionalTendency: number; // 0 = 极度理性, 1 = 极度感性
  /** 表达方式: 简洁 -> 详细 */
  verbosity: number; // 0 = 极度简洁, 1 = 极度详细
  /** 话题偏好: 私密 -> 开放 */
  openness: number; // 0 = 极度私密, 1 = 极度开放
  /** 互动风格: 被动 -> 主动 */
  initiative: number; // 0 = 极度被动, 1 = 极度主动
  /** 幽默感: 严肃 -> 幽默 */
  humor: number; // 0 = 极度严肃, 1 = 极度幽默
  /** 依赖度: 独立 -> 依赖 */
  dependency: number; // 0 = 极度独立, 1 = 极度依赖
  /** 情感表达: 内敛 -> 外向 */
  emotionalExpression: number; // 0 = 极度内敛, 1 = 极度外向
  /** 建议偏好: 倾听 -> 建议 */
  advicePreference: number; // 0 = 只需要倾听, 1 = 主动要建议
}

/**
 * 默认用户风格档案
 */
export function getDefaultUserStyleProfile(): UserStyleProfile {
  return {
    emotionalTendency: 0.5,
    verbosity: 0.5,
    openness: 0.5,
    initiative: 0.5,
    humor: 0.5,
    dependency: 0.5,
    emotionalExpression: 0.5,
    advicePreference: 0.5,
  };
}

/**
 * 人格维度配置
 */
const DIMENSION_CONFIG: Array<{ key: keyof UserStyleProfile; label: string; description: string }> = [
  { key: 'emotionalTendency', label: '情感倾向', description: '用户是理性还是感性' },
  { key: 'verbosity', label: '表达方式', description: '用户喜欢简洁还是详细的对话' },
  { key: 'openness', label: '话题偏好', description: '用户对不同话题的开放程度' },
  { key: 'initiative', label: '互动风格', description: '用户是主动还是被动' },
  { key: 'humor', label: '幽默感', description: '用户的幽默感程度' },
  { key: 'dependency', label: '依赖度', description: '用户对AI的依赖程度' },
  { key: 'emotionalExpression', label: '情感表达', description: '用户情感表达的开放程度' },
  { key: 'advicePreference', label: '建议偏好', description: '用户更想要倾听还是建议' },
];

/**
 * 人格维度存储文件名
 */
const DIMENSIONS_FILE = 'PERSONALITY_DIMENSIONS.json';

/**
 * 获取人格维度文件路径
 */
async function getDimensionsFileUri(): Promise<string> {
  const { getWorkspaceUri } = await import('./workspace');
  return `${getWorkspaceUri()}${DIMENSIONS_FILE}`;
}

/**
 * 加载人格维度数据
 */
export async function loadPersonalityDimensions(): Promise<Record<keyof UserStyleProfile, PersonalityDimension>> {
  try {
    const uri = await getDimensionsFileUri();
    const { readFile } = await import('./workspace');
    const content = await readFile(uri);

    if (content) {
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('[Personality] 加载人格维度失败:', error);
  }

  // 返回默认维度
  return createDefaultPersonalityDimensions();
}

/**
 * 创建默认人格维度
 */
function createDefaultPersonalityDimensions(): Record<keyof UserStyleProfile, PersonalityDimension> {
  const now = new Date().toISOString();
  const dimensions = {} as Record<keyof UserStyleProfile, PersonalityDimension>;

  for (const config of DIMENSION_CONFIG) {
    dimensions[config.key] = {
      name: config.key,
      label: config.label,
      value: 0.5,
      history: [],
      updatedAt: now,
    };
  }

  return dimensions;
}

/**
 * 保存人格维度数据
 */
export async function savePersonalityDimensions(
  dimensions: Record<keyof UserStyleProfile, PersonalityDimension>
): Promise<boolean> {
  try {
    const uri = await getDimensionsFileUri();
    const { writeFile } = await import('./workspace');
    return await writeFile(uri, JSON.stringify(dimensions, null, 2));
  } catch (error) {
    console.error('[Personality] 保存人格维度失败:', error);
    return false;
  }
}

/**
 * 分析用户消息，提取风格偏好
 * 基于关键词和模式匹配进行初步分析
 */
export function analyzeUserStyleFromMessage(message: string): Partial<Record<keyof UserStyleProfile, { delta: number; reason: string }>> {
  const lowerMessage = message.toLowerCase();
  const updates: Partial<Record<keyof UserStyleProfile, { delta: number; reason: string }>> = {};

  // 情感倾向分析
  if (lowerMessage.includes('感觉') || lowerMessage.includes('情绪') || lowerMessage.includes('心情') ||
      lowerMessage.includes('感动') || lowerMessage.includes('难过') || lowerMessage.includes('开心')) {
    updates.emotionalTendency = { delta: 0.1, reason: '表达情感相关内容' };
  }
  if (lowerMessage.includes('应该') || lowerMessage.includes('理性') || lowerMessage.includes('分析')) {
    updates.emotionalTendency = { delta: -0.1, reason: '表达理性思考' };
  }

  // 表达方式分析
  const messageLength = message.length;
  if (messageLength > 200) {
    updates.verbosity = { delta: 0.1, reason: '详细的长消息' };
  } else if (messageLength < 20) {
    updates.verbosity = { delta: -0.1, reason: '简洁的短消息' };
  }

  // 话题开放度分析
  const privateTopics = ['秘密', '隐私', '不要说出去', '别告诉别人'];
  const openTopics = ['分享', '告诉你', '一起讨论', '聊聊'];
  if (privateTopics.some(t => lowerMessage.includes(t))) {
    updates.openness = { delta: -0.1, reason: '涉及隐私话题' };
  }
  if (openTopics.some(t => lowerMessage.includes(t))) {
    updates.openness = { delta: 0.1, reason: '主动分享话题' };
  }

  // 互动主动性分析
  const initiativePhrases = ['你觉得呢', '怎么看', '有什么想法', '问一下', '想问问'];
  const passivePhrases = ['好吧', '随便', '都可以', '嗯', '知道了'];
  if (initiativePhrases.some(t => lowerMessage.includes(t))) {
    updates.initiative = { delta: 0.15, reason: '主动询问AI看法' };
  }
  if (passivePhrases.some(t => lowerMessage.includes(t))) {
    updates.initiative = { delta: -0.1, reason: '被动回应' };
  }

  // 幽默感分析
  const humorPhrases = ['哈哈', '笑', '好玩', '有趣', '逗', '哈哈哈', '🤣', '😂'];
  const seriousPhrases = ['严肃', '认真', '正经', '别闹'];
  if (humorPhrases.some(t => lowerMessage.includes(t))) {
    updates.humor = { delta: 0.15, reason: '使用幽默表达' };
  }
  if (seriousPhrases.some(t => lowerMessage.includes(t))) {
    updates.humor = { delta: -0.1, reason: '表达严肃态度' };
  }

  // 依赖度分析
  const dependencyPhrases = ['陪我', '不要走', '想你了', '只有你', '离不开'];
  const independentPhrases = ['我自己', '不用管', '自己可以', '不用陪'];
  if (dependencyPhrases.some(t => lowerMessage.includes(t))) {
    updates.dependency = { delta: 0.1, reason: '表达依赖情感' };
  }
  if (independentPhrases.some(t => lowerMessage.includes(t))) {
    updates.dependency = { delta: -0.1, reason: '表达独立性' };
  }

  // 情感表达分析
  const emotionalWords = ['爱', '喜欢', '讨厌', '恨', '害怕', '担心', '幸福', '温暖'];
  if (emotionalWords.some(t => lowerMessage.includes(t))) {
    updates.emotionalExpression = { delta: 0.1, reason: '直接表达情感' };
  }

  // 建议偏好分析
  const adviceRequests = ['怎么办', '怎么处理', '给我建议', '帮我分析', '你说我该'];
  const listeningRequests = ['听我说', '倾诉', '只是想说', '陪我聊'];
  if (adviceRequests.some(t => lowerMessage.includes(t))) {
    updates.advicePreference = { delta: 0.15, reason: '寻求建议' };
  }
  if (listeningRequests.some(t => lowerMessage.includes(t))) {
    updates.advicePreference = { delta: -0.15, reason: '只想要倾听' };
  }

  return updates;
}

/**
 * 更新人格维度
 * 在每轮对话后调用此函数来分析用户偏好变化
 */
export async function updatePersonalityDimensions(
  userMessage: string,
  aiResponse: string
): Promise<{
  updated: boolean;
  changes: string[];
}> {
  try {
    // 分析用户消息
    const styleUpdates = analyzeUserStyleFromMessage(userMessage);

    if (Object.keys(styleUpdates).length === 0) {
      return { updated: false, changes: [] };
    }

    // 加载当前维度
    const dimensions = await loadPersonalityDimensions();
    const changes: string[] = [];
    const now = new Date().toISOString();

    // 更新每个维度
    for (const [key, update] of Object.entries(styleUpdates)) {
      const dimensionKey = key as keyof UserStyleProfile;
      const dimension = dimensions[dimensionKey];

      if (dimension) {
        // 计算新值（限制在0-1范围内）
        const newValue = Math.max(0, Math.min(1, dimension.value + update.delta));

        // 如果变化显著（大于0.05），记录变化
        if (Math.abs(newValue - dimension.value) >= 0.05) {
          // 添加快照到历史
          dimension.history.push({
            timestamp: now,
            value: newValue,
            reason: update.reason,
            sourceMessage: userMessage.substring(0, 100),
          });

          // 限制历史记录数量（保留最近20条）
          if (dimension.history.length > 20) {
            dimension.history = dimension.history.slice(-20);
          }

          dimension.value = newValue;
          dimension.updatedAt = now;

          changes.push(`${dimension.label}: ${Math.round(dimension.value * 100)}%`);
        }
      }
    }

    // 保存更新后的维度
    if (changes.length > 0) {
      await savePersonalityDimensions(dimensions);
      console.log('[Personality] 人格维度已更新:', changes);
    }

    return {
      updated: changes.length > 0,
      changes,
    };
  } catch (error) {
    console.error('[Personality] 更新人格维度失败:', error);
    return { updated: false, changes: [] };
  }
}

/**
 * 获取当前用户风格档案
 */
export async function getUserStyleProfile(): Promise<UserStyleProfile> {
  try {
    const dimensions = await loadPersonalityDimensions();

    return {
      emotionalTendency: dimensions.emotionalTendency.value,
      verbosity: dimensions.verbosity.value,
      openness: dimensions.openness.value,
      initiative: dimensions.initiative.value,
      humor: dimensions.humor.value,
      dependency: dimensions.dependency.value,
      emotionalExpression: dimensions.emotionalExpression.value,
      advicePreference: dimensions.advicePreference.value,
    };
  } catch (error) {
    console.error('[Personality] 获取用户风格档案失败:', error);
    return getDefaultUserStyleProfile();
  }
}

/**
 * 根据用户风格生成交互建议
 * 用于调整AI的响应策略
 */
export async function getInteractionSuggestions(): Promise<{
  style: 'concise' | 'balanced' | 'detailed';
  tone: 'formal' | 'casual' | 'humorous';
  approach: 'listening' | 'advisory' | 'balanced';
  emoji: 'minimal' | 'moderate' | 'frequent';
}> {
  const profile = await getUserStyleProfile();

  return {
    // 基于verbosity
    style: profile.verbosity < 0.3 ? 'concise' : profile.verbosity > 0.7 ? 'detailed' : 'balanced',

    // 基于humor
    tone: profile.humor < 0.3 ? 'formal' : profile.humor > 0.6 ? 'humorous' : 'casual',

    // 基于advicePreference
    approach: profile.advicePreference < 0.3 ? 'listening' : profile.advicePreference > 0.7 ? 'advisory' : 'balanced',

    // 基于emotionalExpression
    emoji: profile.emotionalExpression < 0.3 ? 'minimal' : profile.emotionalExpression > 0.6 ? 'frequent' : 'moderate',
  };
}

/**
 * 获取人格维度变化历史
 */
export async function getPersonalityDimensionHistory(
  dimensionKey?: keyof UserStyleProfile
): Promise<{
  dimension: string;
  label: string;
  currentValue: number;
  history: PersonalityDimensionSnapshot[];
}[]> {
  const dimensions = await loadPersonalityDimensions();

  if (dimensionKey) {
    const dimension = dimensions[dimensionKey];
    return [{
      dimension: dimensionKey,
      label: dimension.label,
      currentValue: dimension.value,
      history: dimension.history,
    }];
  }

  // 返回所有维度历史
  return (Object.keys(dimensions) as Array<keyof UserStyleProfile>).map(key => ({
    dimension: key,
    label: dimensions[key].label,
    currentValue: dimensions[key].value,
    history: dimensions[key].history,
  }));
}

/**
 * 导出人格维度为JSON
 */
export async function exportPersonalityDimensions(): Promise<{
  success: boolean;
  data?: string;
  filename?: string;
}> {
  try {
    const dimensions = await loadPersonalityDimensions();
    const profile = await getUserStyleProfile();

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      dimensions,
      userStyleProfile: profile,
      suggestions: await getInteractionSuggestions(),
    };

    return {
      success: true,
      data: JSON.stringify(exportData, null, 2),
      filename: `personality_dimensions_${new Date().toISOString().split('T')[0]}.json`,
    };
  } catch (error) {
    console.error('[Personality] 导出人格维度失败:', error);
    return { success: false };
  }
}

/**
 * 重置人格维度
 */
export async function resetPersonalityDimensions(): Promise<boolean> {
  try {
    const defaultDimensions = createDefaultPersonalityDimensions();
    return await savePersonalityDimensions(defaultDimensions);
  } catch (error) {
    console.error('[Personality] 重置人格维度失败:', error);
    return false;
  }
}
