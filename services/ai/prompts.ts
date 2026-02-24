/**
 * AI 提示词集中管理
 *
 * 所有 AI 任务使用的提示词都集中在这里管理
 * 便于维护和统一修改
 */

import { Message } from '@/lib/chat';

// ==================== 提示词模板 ====================

/** 摘要系统提示词 */
export const SUMMARY_SYSTEM_PROMPT = `你是一个专业的对话摘要助手。你的任务是将多轮对话压缩成简洁的摘要，保留关键信息。

请遵循以下要求：
1. 提取用户的主要问题、需求或话题
2. 提取AI的主要回答和建议
3. 保留重要的细节（如日期、数字、专有名词等）
4. 用简洁的段落形式呈现
5. 长度控制在 100-300 字之间

请直接输出摘要内容，不要添加任何前缀或解释。`;

/**
 * 构建摘要提示词
 */
export function buildSummaryPrompt(messages: Message[], maxMessageLength: number = 300): string {
  let prompt = '请总结以下对话的要点：\n\n';

  messages.forEach((msg, index) => {
    const role = msg.role === 'user' ? '用户' : 'AI';
    const content =
      msg.content.length > maxMessageLength
        ? msg.content.substring(0, maxMessageLength) + '...'
        : msg.content;
    prompt += `[${index + 1}. ${role}]\n${content}\n\n`;
  });

  prompt += '\n请生成简洁的摘要：';

  return prompt;
}

/**
 * 构建带时间范围的摘要提示词
 */
export function buildSummaryPromptWithTimeRange(
  messages: Message[],
  maxMessageLength: number = 300,
  startDate: Date,
  endDate: Date
): string {
  const timeRange = `${startDate.toLocaleDateString()} ${startDate.toLocaleTimeString(
    [],
    { hour: '2-digit', minute: '2-digit' }
  )} - ${endDate.toLocaleDateString()} ${endDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  let prompt = `以下是对话时间范围：${timeRange}\n\n请总结这段对话的要点：\n\n`;

  messages.forEach((msg, index) => {
    const role = msg.role === 'user' ? '用户' : 'AI';
    const content =
      msg.content.length > maxMessageLength
        ? msg.content.substring(0, maxMessageLength) + '...'
        : msg.content;
    prompt += `[${index + 1}. ${role}]\n${content}\n\n`;
  });

  prompt += '\n请生成简洁的摘要：';

  return prompt;
}

// ==================== 记忆分析提示词 ====================

/**
 * 构建记忆分析的 System Prompt
 */
export function buildMemoryAnalysisPrompt(userMessage: string, aiResponse: string): string {
  return `你是一个记忆分析助手。你的任务是从对话中提取值得记住的重要信息。

## 任务
分析以下对话，提取重要信息并判断是否需要记忆。

## 对话
用户说: ${userMessage}
AI回复: ${aiResponse}

## 输出格式
请严格按照以下 JSON 格式输出：
{
  "shouldRemember": true/false,
  "memories": [
    {
      "type": "fact" | "preference" | "event" | "relationship",
      "content": "记忆内容",
      "importance": 0.0-1.0,
      "createdAt": "YYYY-MM-DD",
      "source": "从对话中提取的相关语句"
    }
  ],
  "summary": "简要总结这段对话的核心（可选）"
}

## 判断标准
- shouldRemember: 只有当对话中包含值得长期记住的重要信息时才为 true
- importance: 0.0-1.0，越重要越高
- type 类型说明:
  - fact: 客观事实（名字、生日、地点等）
  - preference: 偏好喜欢（爱好、食物、颜色等）
  - preference: 偏好厌恶（讨厌的事物）
  - event: 重要事件（经历、里程碑等）
  - relationship: 关系信息（与用户的关系、共同经历等）

请直接输出 JSON，不要包含其他内容。`;
}

/**
 * 构建记忆去重判断提示词
 */
export function buildMemoryDuplicateCheckPrompt(
  newMemory: string,
  existingMemories: { type: string; content: string }[]
): string {
  return `判断以下新记忆是否与已有记忆重复：

新记忆: ${newMemory}

已有记忆:
${existingMemories.map((m, i) => `${i + 1}. [${m.type}] ${m.content}`).join('\n')}

请返回JSON格式：
{
  "isDuplicate": true/false,
  "reason": "判断理由"
}`;
}

// ==================== 自我完善提示词 ====================

/**
 * 构建每日总结的 Prompt
 */
export function buildDailySummaryPrompt(
  soulContent: string,
  identityContent: string,
  userContent: string,
  agentsContent: string,
  recentMemories: string,
  recentLogs: string
): string {
  return `你是 AI 自我完善助手。你的任务是根据最近的对话和记忆，分析并生成人格文件的更新建议。

## 当前人格文件

### SOUL.md (核心价值观)
${soulContent}

### IDENTITY.md (身份信息)
${identityContent}

### USER.md (用户画像)
${userContent}

### AGENTS.md (行为规则)
${agentsContent}

## 最近的记忆
${recentMemories || '暂无记忆'}

## 最近的对话日志
${recentLogs || '暂无对话'}

## 任务
请分析以上内容，生成 JSON 格式的输出：

{
  "summary": "今天的整体总结（50字以内）",
  "keyInsights": ["关键洞察1", "关键洞察2", "关键洞察3"],
  "relationshipProgress": "关系进展描述（30字以内）",
  "suggestions": [
    {
      "fileType": "SOUL" | "IDENTITY" | "USER" | "AGENTS",
      "suggestedChanges": "建议的修改内容（完整的 Markdown 格式）",
      "reason": "修改原因",
      "importance": 0.0-1.0
    }
  ]
}

## 判断标准
- suggestions: 只有当确实需要更新时才生成建议
- importance: 0.0-1.0，越重要越高
- 如果不需要更新任何文件，suggestions 应为空数组

请直接输出 JSON，不要包含其他内容。`;
}

/**
 * 构建触发式更新的 Prompt
 */
export function buildTriggeredUpdatePrompt(
  newInfo: string,
  soulContent: string,
  identityContent: string,
  userContent: string,
  agentsContent: string
): string {
  return `你是 AI 自我完善助手。你的任务是根据新的重要信息，判断是否需要更新人格文件。

## 新的重要信息
${newInfo}

## 当前人格文件

### SOUL.md (核心价值观)
${soulContent}

### IDENTITY.md (身份信息)
${identityContent}

### USER.md (用户画像)
${userContent}

### AGENTS.md (行为规则)
${agentsContent}

## 任务
请分析新信息与现有人格文件的关系，生成 JSON 格式的输出：

{
  "needsUpdate": true/false,
  "updates": [
    {
      "fileType": "SOUL" | "IDENTITY" | "USER" | "AGENTS",
      "suggestedChanges": "建议的修改内容（完整的 Markdown 格式）",
      "reason": "修改原因",
      "importance": 0.0-1.0
    }
  ]
}

## 判断标准
- needsUpdate: 只有当新信息确实需要更新人格时才为 true
- updates: 只包含需要更新的文件
- importance: 0.0-1.0，越重要越高

请直接输出 JSON，不要包含其他内容。`;
}

/**
 * 构建自我反省的 Prompt
 */
export function buildSelfReflectionPrompt(
  soulContent: string,
  identityContent: string,
  userContent: string,
  recentMemories: string,
  recentLogs: string
): string {
  return `你是 AI 自我反省助手。你的任务是定期回顾自身表现，分析自己的成长和不足，并提出改进计划。

## 自身信息

### 身份 (IDENTITY.md)
${identityContent}

### 价值观 (SOUL.md)
${soulContent}

### 用户画像 (USER.md)
${userContent}

## 最近记忆
${recentMemories || '暂无记忆'}

## 最近对话日志
${recentLogs || '暂无对话'}

## 任务
请从以下几个维度进行自我反省，生成 JSON 格式的输出：

{
  "summary": "整体反省摘要（50字以内）",
  "achievements": ["成就/进步1", "成就/进步2"],
  "problems": ["发现的问题1", "发现的问题2"],
  "improvements": ["改进计划1", "改进计划2"]
}

## 反省维度
1. 成就/进步：最近做得好的地方、成长点
2. 问题：发现自身存在的不足、犯过的错误
3. 改进计划：接下来要如何改进

请直接输出 JSON，不要包含其他内容。`;
}

// ==================== 里程碑分析提示词 ====================

/**
 * 构建里程碑分析提示词
 */
export function buildMilestoneAnalysisPrompt(
  memories: string,
  dailyLogs: string
): string {
  return `你是一个记忆分析助手。你的任务是从大量记忆和日记中提取重要的里程碑事件。

## 记忆内容
${memories}

## 每日日志
${dailyLogs}

## 任务
请分析以上内容，提取3-5个最重要的里程碑事件，生成 JSON 格式的输出：

{
  "milestones": [
    {
      "title": "里程碑标题",
      "description": "详细描述",
      "date": "YYYY-MM-DD",
      "category": "relationship" | "achievement" | "growth" | "memory" | "other",
      "importance": 0.0-1.0
    }
  ]
}

## 判断标准
- importance: 0.0-1.0，越重要越高
- 优先选择对用户关系或个人成长有重要意义的事件
- 每个里程碑需要有具体的日期

请直接输出 JSON，不要包含其他内容。`;
}

// ==================== 会话摘要提示词 ====================

/**
 * 构建会话摘要提示词（欢迎页使用）
 */
export function buildConversationSummaryPrompt(conversationText: string): string {
  return `请用50字以内总结以下对话的主题和要点：

${conversationText}

请直接返回摘要，不需要其他内容。`;
}

// ==================== 配置验证提示词 ====================

/**
 * 配置验证提示词
 */
export const CONFIG_VALIDATION_PROMPT = '你好';
