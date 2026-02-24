/**
 * AI 自我完善服务
 *
 * 提供人格文件的自动更新功能：
 * - 每天定时总结更新
 * - 触发式更新（重要新信息检测）
 */

import { generateText, Output } from 'ai';
import { z } from 'zod/v4';
import {
  getCoreFileUri,
  readCoreFile,
  writeCoreFile,
  appendCoreFile,
  readFile,
  writeFile,
  formatDate,
  CORE_FILES,
  type CoreFileName,
} from './workspace';
import { createProvider, loadConfig, type AIConfig } from './ai';
import {
  buildDailySummaryPrompt,
  buildTriggeredUpdatePrompt,
  buildSelfReflectionPrompt,
} from './ai/prompts';

// ==================== 类型定义 ====================

// 需要更新的文件类型
export type PersonalityFileType = 'SOUL' | 'IDENTITY' | 'USER' | 'AGENTS';

// 更新建议（AI 返回的格式）
export interface UpdateSuggestion {
  fileType: PersonalityFileType;
  suggestedChanges: string;
  reason: string;
  importance: number;
}

// 每日总结结果
export interface DailySummaryResult {
  date: string;
  summary: string;
  keyInsights: string[];
  relationshipProgress: string;
  suggestions: UpdateSuggestion[];
  success: boolean;
  error?: string;
}

// 上次更新时间记录
export interface LastUpdateRecord {
  lastDailyUpdate: string; // ISO 日期
  lastTriggeredUpdate: string; // ISO 时间戳
  lastSelfReflection: string; // ISO 时间戳
  updateCount: number;
  conversationCount: number; // 会话计数（用于触发反省）
}

// ==================== 存储键 ====================

const LAST_UPDATE_KEY = 'personality_last_update';

// ==================== 辅助函数 ====================

/**
 * 获取当前日期字符串
 */
function getCurrentDateStr(): string {
  return formatDate(new Date());
}

/**
 * 读取上次更新时间记录
 */
async function getLastUpdateRecord(): Promise<LastUpdateRecord> {
  try {
    const { readFile } = await import('./workspace');
    const uri = getCoreFileUri(CORE_FILES.MEMORY); // 使用 MEMORY.md 所在目录
    const baseUri = uri.replace(CORE_FILES.MEMORY, '');
    const recordFile = `${baseUri}.last_update.json`;

    const content = await readFile(recordFile);
    if (content) {
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('[SelfImprovement] 读取更新记录失败:', error);
  }

  return {
    lastDailyUpdate: '',
    lastTriggeredUpdate: '',
    lastSelfReflection: '',
    updateCount: 0,
    conversationCount: 0,
  };
}

/**
 * 保存上次更新时间记录
 */
async function saveLastUpdateRecord(record: LastUpdateRecord): Promise<void> {
  try {
    const uri = getCoreFileUri(CORE_FILES.MEMORY);
    const baseUri = uri.replace(CORE_FILES.MEMORY, '');
    const recordFile = `${baseUri}.last_update.json`;

    await writeFile(recordFile, JSON.stringify(record, null, 2));
  } catch (error) {
    console.error('[SelfImprovement] 保存更新记录失败:', error);
  }
}

// ==================== 检查是否需要更新 ====================

/**
 * 检查是否需要进行每日总结
 */
export async function shouldPerformDailyUpdate(): Promise<boolean> {
  const record = await getLastUpdateRecord();
  const today = getCurrentDateStr();

  // 如果今天已经更新过，不需要再次更新
  if (record.lastDailyUpdate === today) {
    return false;
  }

  return true;
}

/**
 * 检查是否需要进行触发式更新（重要信息）
 */
export async function shouldPerformTriggeredUpdate(
  newInfoImportance: number = 0.7
): Promise<boolean> {
  const record = await getLastUpdateRecord();
  const now = Date.now();

  // 如果距离上次触发式更新不到1小时，不进行更新
  if (record.lastTriggeredUpdate) {
    const lastUpdate = new Date(record.lastTriggeredUpdate).getTime();
    const hourInMs = 60 * 60 * 1000;

    if (now - lastUpdate < hourInMs) {
      return false;
    }
  }

  // 重要性阈值判断
  return newInfoImportance >= 0.7;
}

// ==================== 读取人格文件 ====================

/**
 * 读取所有核心人格文件
 */
export async function readAllPersonalityFiles(): Promise<Record<PersonalityFileType, string>> {
  const [soul, identity, user, agents] = await Promise.all([
    readCoreFile(CORE_FILES.SOUL),
    readCoreFile(CORE_FILES.IDENTITY),
    readCoreFile(CORE_FILES.USER),
    readCoreFile(CORE_FILES.AGENTS),
  ]);

  return {
    SOUL: soul || '',
    IDENTITY: identity || '',
    USER: user || '',
    AGENTS: agents || '',
  };
}

// ==================== AI 总结生成 ====================

/**
 * 使用 AI 生成每日总结
 */
export async function generateDailySummary(config: AIConfig): Promise<DailySummaryResult> {
  try {
    const today = getCurrentDateStr();

    // 读取所有人格文件
    const files = await readAllPersonalityFiles();

    // 读取最近的记忆和日志
    const memoryContent = await readCoreFile(CORE_FILES.MEMORY);
    const recentMemories = memoryContent
      ? memoryContent.split('---').slice(-3).join('---') // 最近3条记忆
      : '';

    // 读取最近7天的日志
    const { listDailyLogs, readDailyLog } = await import('./workspace');
    const logs = await listDailyLogs();
    const recentLogs: string[] = [];

    for (const logFile of logs.slice(0, 7)) {
      const dateMatch = logFile.match(/(\d{4}-\d{2}-\d{2})\.md/);
      if (dateMatch) {
        const logContent = await readDailyLog(new Date(dateMatch[1]));
        if (logContent) {
          recentLogs.push(`## ${dateMatch[1]}\n${logContent.substring(0, 500)}`);
        }
      }
    }

    const provider = createProvider(config);
    const prompt = buildDailySummaryPrompt(
      files.SOUL,
      files.IDENTITY,
      files.USER,
      files.AGENTS,
      recentMemories,
      recentLogs.join('\n\n')
    );

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          summary: z.string(),
          keyInsights: z.array(z.string()),
          relationshipProgress: z.string(),
          suggestions: z.array(
            z.object({
              fileType: z.enum(['SOUL', 'IDENTITY', 'USER', 'AGENTS']),
              suggestedChanges: z.string(),
              reason: z.string(),
              importance: z.number().min(0).max(1),
            })
          ),
        }),
      }),
    });

    const parsed = result.output;

    // 更新记录
    const record = await getLastUpdateRecord();
    record.lastDailyUpdate = today;
    record.updateCount += 1;
    await saveLastUpdateRecord(record);

    return {
      date: today,
      summary: parsed.summary,
      keyInsights: parsed.keyInsights,
      relationshipProgress: parsed.relationshipProgress,
      suggestions: parsed.suggestions,
      success: true,
    };
  } catch (error) {
    console.error('[SelfImprovement] 每日总结失败:', error);
    return {
      date: getCurrentDateStr(),
      summary: '',
      keyInsights: [],
      relationshipProgress: '',
      suggestions: [],
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

// ==================== 触发式更新 ====================

/**
 * 处理触发式更新
 */
export async function processTriggeredUpdate(
  config: AIConfig,
  newInfo: string,
  importance: number = 0.7
): Promise<{
  success: boolean;
  updated: boolean;
  updates: UpdateSuggestion[];
  error?: string;
}> {
  try {
    // 检查是否应该进行触发式更新
    if (!(await shouldPerformTriggeredUpdate(importance))) {
      return {
        success: true,
        updated: false,
        updates: [],
        error: '距离上次更新不足1小时或重要性不足',
      };
    }

    // 读取所有人格文件
    const files = await readAllPersonalityFiles();

    const provider = createProvider(config);
    const prompt = buildTriggeredUpdatePrompt(
      newInfo,
      files.SOUL,
      files.IDENTITY,
      files.USER,
      files.AGENTS
    );

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          needsUpdate: z.boolean(),
          updates: z.array(
            z.object({
              fileType: z.enum(['SOUL', 'IDENTITY', 'USER', 'AGENTS']),
              suggestedChanges: z.string(),
              reason: z.string(),
              importance: z.number().min(0).max(1),
            })
          ),
        }),
      }),
    });

    const parsed = result.output;

    if (!parsed.needsUpdate || parsed.updates.length === 0) {
      return {
        success: true,
        updated: false,
        updates: [],
      };
    }

    // 执行更新
    for (const update of parsed.updates) {
      const fileMap: Record<PersonalityFileType, CoreFileName> = {
        SOUL: CORE_FILES.SOUL,
        IDENTITY: CORE_FILES.IDENTITY,
        USER: CORE_FILES.USER,
        AGENTS: CORE_FILES.AGENTS,
      };

      await writeCoreFile(fileMap[update.fileType], update.suggestedChanges);
    }

    // 更新记录
    const record = await getLastUpdateRecord();
    record.lastTriggeredUpdate = new Date().toISOString();
    record.updateCount += 1;
    await saveLastUpdateRecord(record);

    return {
      success: true,
      updated: true,
      updates: parsed.updates,
    };
  } catch (error) {
    console.error('[SelfImprovement] 触发式更新失败:', error);
    return {
      success: false,
      updated: false,
      updates: [],
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

// ==================== 执行每日更新 ====================

/**
 * 执行每日总结更新
 * 此函数应该在每天首次打开应用时调用
 */
export async function performDailyUpdate(): Promise<DailySummaryResult> {
  try {
    // 检查是否需要更新
    if (!(await shouldPerformDailyUpdate())) {
      return {
        date: getCurrentDateStr(),
        summary: '今日已更新',
        keyInsights: [],
        relationshipProgress: '',
        suggestions: [],
        success: true,
        error: '今日已更新',
      };
    }

    // 加载 AI 配置
    const config = await loadConfig();

    // 生成每日总结
    const summaryResult = await generateDailySummary(config);

    // 如果有更新建议，执行更新
    if (summaryResult.success && summaryResult.suggestions.length > 0) {
      for (const suggestion of summaryResult.suggestions) {
        const fileMap: Record<PersonalityFileType, CoreFileName> = {
          SOUL: CORE_FILES.SOUL,
          IDENTITY: CORE_FILES.IDENTITY,
          USER: CORE_FILES.USER,
          AGENTS: CORE_FILES.AGENTS,
        };

        await writeCoreFile(fileMap[suggestion.fileType], suggestion.suggestedChanges);
      }
    }

    return summaryResult;
  } catch (error) {
    console.error('[SelfImprovement] 每日更新失败:', error);
    return {
      date: getCurrentDateStr(),
      summary: '',
      keyInsights: [],
      relationshipProgress: '',
      suggestions: [],
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

// ==================== 重要信息检测 ====================

/**
 * 需要触发更新的重要信息关键词
 */
export const IMPORTANCE_TRIGGER_KEYWORDS = [
  '我的名字是',
  '我叫',
  '我叫做',
  '我喜欢',
  '我讨厌',
  '我的生日',
  '我的爱好',
  '我的兴趣',
  '我的梦想',
  '我的目标',
  '我毕业',
  '我在哪里工作',
  '我的公司',
  '我的家庭',
  '我结婚',
  '我有孩子',
  '我搬到',
  '我换工作',
  '重要',
  '难忘',
  '生日快乐',
  '纪念日',
];

/**
 * 判断信息是否重要到需要更新人格
 */
export function isImportantInfo(text: string): boolean {
  const lowerText = text.toLowerCase();
  return IMPORTANCE_TRIGGER_KEYWORDS.some(keyword =>
    lowerText.includes(keyword.toLowerCase())
  );
}

/**
 * 评估信息重要性
 */
export function evaluateInfoImportance(text: string): number {
  let importance = 0;

  // 关键词匹配
  const importantKeywords = [
    { keyword: '我的名字', weight: 0.9 },
    { keyword: '我叫', weight: 0.9 },
    { keyword: '生日', weight: 0.9 },
    { keyword: '梦想', weight: 0.8 },
    { keyword: '目标', weight: 0.7 },
    { keyword: '工作', weight: 0.7 },
    { keyword: '家庭', weight: 0.8 },
    { keyword: '结婚', weight: 0.9 },
    { keyword: '孩子', weight: 0.8 },
    { keyword: '喜欢', weight: 0.6 },
    { keyword: '讨厌', weight: 0.6 },
    { keyword: '重要', weight: 0.5 },
    { keyword: '难忘', weight: 0.7 },
    { keyword: '毕业', weight: 0.8 },
  ];

  for (const { keyword, weight } of importantKeywords) {
    if (text.toLowerCase().includes(keyword)) {
      importance = Math.max(importance, weight);
    }
  }

  return importance;
}

// ==================== 自动集成到对话 ====================

/**
 * 在对话中检测并处理重要信息
 */
export async function processImportantInfoInConversation(
  userMessage: string,
  aiResponse: string
): Promise<{
  detected: boolean;
  importance: number;
  updated: boolean;
  error?: string;
}> {
  // 检测是否包含重要信息
  if (!isImportantInfo(userMessage)) {
    return {
      detected: false,
      importance: 0,
      updated: false,
    };
  }

  // 评估重要性
  const importance = evaluateInfoImportance(userMessage);

  if (importance < 0.6) {
    return {
      detected: true,
      importance,
      updated: false,
    };
  }

  try {
    // 执行触发式更新
    const updateResult = await processTriggeredUpdate(
      await loadConfig(),
      `用户说: ${userMessage}\nAI回复: ${aiResponse}`,
      importance
    );

    return {
      detected: true,
      importance,
      updated: updateResult.updated,
      error: updateResult.error,
    };
  } catch (error) {
    return {
      detected: true,
      importance,
      updated: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

// ==================== 获取更新状态 ====================

/**
 * 获取自我完善状态
 */
export async function getSelfImprovementStatus(): Promise<{
  lastDailyUpdate: string;
  lastTriggeredUpdate: string;
  updateCount: number;
  shouldUpdateToday: boolean;
}> {
  const record = await getLastUpdateRecord();
  const today = getCurrentDateStr();

  return {
    lastDailyUpdate: record.lastDailyUpdate,
    lastTriggeredUpdate: record.lastTriggeredUpdate,
    updateCount: record.updateCount,
    shouldUpdateToday: record.lastDailyUpdate !== today,
  };
}

// ==================== 自我反省系统 ====================

const IMPROVEMENT_FILE = 'IMPROVEMENT.md';

/**
 * 获取反省文件 URI
 */
async function getImprovementFileUri(): Promise<string> {
  const { getWorkspaceUri } = await import('./workspace');
  return `${getWorkspaceUri()}${IMPROVEMENT_FILE}`;
}

/**
 * 读取反省记录
 */
export async function readSelfReflections(): Promise<string[]> {
  try {
    const uri = await getImprovementFileUri();
    const content = await readFile(uri);

    if (!content) return [];

    // 按日期分割，每个反省记录以日期开头
    const reflections = content.split(/(?=^## \d{4}-\d{2}-\d{2})/m);
    return reflections.filter(r => r.trim());
  } catch (error) {
    console.error('[SelfImprovement] 读取反省记录失败:', error);
    return [];
  }
}

/**
 * 保存反省记录
 */
async function saveReflection(reflection: string): Promise<void> {
  try {
    const uri = await getImprovementFileUri();
    const existing = await readFile(uri);

    const newContent = existing
      ? `${existing}\n\n${reflection}`
      : reflection;

    await writeFile(uri, newContent);
  } catch (error) {
    console.error('[SelfImprovement] 保存反省记录失败:', error);
    throw error;
  }
}

/**
 * 检查是否需要进行自我反省（每周一次）
 */
export async function shouldPerformSelfReflection(): Promise<boolean> {
  const record = await getLastUpdateRecord();

  // 将会话计数转换为布尔值：达到20次返回true，否则返回false
  return record.conversationCount >= 20;
}

/**
 * 增加会话计数
 */
export async function incrementConversationCount(): Promise<void> {
  const record = await getLastUpdateRecord();
  record.conversationCount = (record.conversationCount || 0) + 1;
  await saveLastUpdateRecord(record);
}

/**
 * 自我升级反省 - 定期回顾自身表现并提出改进
 */
export async function performSelfReflection(config: AIConfig): Promise<{
  success: boolean;
  reflection?: {
    date: string;
    summary: string;
    achievements: string[];
    problems: string[];
    improvements: string[];
  };
  error?: string;
}> {
  try {
    const today = getCurrentDateStr();

    // 读取人格文件
    const files = await readAllPersonalityFiles();

    // 读取最近的记忆和日志
    const memoryContent = await readCoreFile(CORE_FILES.MEMORY);
    const recentMemories = memoryContent
      ? memoryContent.split('---').slice(-5).join('---')
      : '';

    const { listDailyLogs, readDailyLog } = await import('./workspace');
    const logs = await listDailyLogs();
    const recentLogs: string[] = [];

    for (const logFile of logs.slice(0, 7)) {
      const dateMatch = logFile.match(/(\d{4}-\d{2}-\d{2})\.md/);
      if (dateMatch) {
        const logContent = await readDailyLog(new Date(dateMatch[1]));
        if (logContent) {
          recentLogs.push(`## ${dateMatch[1]}\n${logContent.substring(0, 300)}`);
        }
      }
    }

    const provider = createProvider(config);
    const prompt = buildSelfReflectionPrompt(
      files.SOUL,
      files.IDENTITY,
      files.USER,
      recentMemories,
      recentLogs.join('\n\n')
    );

    const result = await generateText({
      model: provider.chat(config.model),
      prompt,
      output: Output.object({
        schema: z.object({
          summary: z.string(),
          achievements: z.array(z.string()),
          problems: z.array(z.string()),
          improvements: z.array(z.string()),
        }),
      }),
    });

    const parsed = result.output;

    // 构建反省记录
    const reflectionContent = `## ${today}

### 反省摘要
${parsed.summary}

### 成就/进步
${parsed.achievements.map(a => `- ${a}`).join('\n')}

### 发现的问题
${parsed.problems.map(p => `- ${p}`).join('\n')}

### 改进计划
${parsed.improvements.map(i => `- ${i}`).join('\n')}`;

    // 保存反省记录
    await saveReflection(reflectionContent);

    // 将反省总结追加到AGENTS.md
    try {
      const agentsContent = await readCoreFile(CORE_FILES.AGENTS);
      const summaryLine = `\n\n## 反省总结 (${today})\n${parsed.summary}`;

      const newAgentsContent = agentsContent
        ? `${agentsContent}${summaryLine}`
        : `# AGENTS.md - 行为协议\n${summaryLine}`;

      await writeCoreFile(CORE_FILES.AGENTS, newAgentsContent);
      console.log('[SelfImprovement] 反省总结已追加到AGENTS.md');
    } catch (error) {
      console.error('[SelfImprovement] 追加到AGENTS.md失败:', error);
    }

    // 更新反省时间记录
    const record = await getLastUpdateRecord();
    record.lastSelfReflection = new Date().toISOString();
    record.conversationCount = 0; // 重置会话计数
    await saveLastUpdateRecord(record);

    return {
      success: true,
      reflection: {
        date: today,
        summary: parsed.summary,
        achievements: parsed.achievements,
        problems: parsed.problems,
        improvements: parsed.improvements,
      },
    };
  } catch (error) {
    console.error('[SelfImprovement] 自我反省失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}
