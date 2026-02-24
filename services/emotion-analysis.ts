/**
 * 情绪分析服务
 *
 * 功能：
 * - 分析对话内容识别用户情绪状态
 * - 存储情绪统计数据
 * - 提供情绪统计查询接口
 */

import { getDatabase } from '@/lib/database';
import { sendMessage, loadConfig } from '@/services/ai/AIService';

// ==================== 情绪类型定义 ====================

export type EmotionType =
  | 'happy'      // 开心、愉悦
  | 'sad'        // 悲伤、沮丧
  | 'anxious'    // 焦虑、不安
  | 'angry'      // 愤怒、生气
  | 'neutral'    // 中性
  | 'excited'    // 兴奋、激动
  | 'calm'       // 平静、从容
  | 'fearful'    // 恐惧、害怕
  | 'confused'   // 困惑、迷茫
  | 'hopeful'    // 充满希望
  | 'grateful'   // 感激、感恩
  | 'lonely';    // 孤独、寂寞

export interface EmotionRecord {
  id: string;
  conversationId: string;
  messageId: string;
  emotion: EmotionType;
  intensity: number;      // 0-1，强度
  confidence: number;    // 0-1，置信度
  timestamp: number;
  createdAt?: string;
}

export interface EmotionStats {
  totalMessages: number;
  emotionDistribution: Record<EmotionType, number>;
  averageIntensity: number;
  dominantEmotion: EmotionType;
  trendData: {
    date: string;
    emotion: EmotionType;
    intensity: number;
  }[];
}

// ==================== 提示词 ====================

const EMOTION_ANALYSIS_PROMPT = `你是一个情绪分析助手。你的任务是从用户的消息中分析其情绪状态。

## 任务
分析以下用户消息，判断其情绪状态。

## 用户消息
{message}

## 输出格式
请严格按照以下 JSON 格式输出：
{{
  "emotion": "情绪类型",
  "intensity": 0.0-1.0,
  "confidence": 0.0-1.0
}}

## 情绪类型说明
- happy: 开心、愉悦、快乐
- sad: 悲伤、沮丧、失落
- anxious: 焦虑、不安、担忧
- angry: 愤怒、生气、恼火
- neutral: 中性、无明显情绪
- excited: 兴奋、激动、热情
- calm: 平静、从容、放松
- fearful: 恐惧、害怕、惊恐
- confused: 困惑、迷茫、不解
- hopeful: 充满希望、乐观
- grateful: 感激、感恩、感谢
- lonely: 孤独、寂寞、孤单

## 判断标准
- intensity: 情绪强度，0.0表示非常微弱，1.0表示非常强烈
- confidence: 分析置信度，反映对判断的自信程度
- 优先选择最准确的单一情绪类型
- 如果消息中没有明显情绪，返回 "neutral"

请直接输出 JSON，不要包含其他内容。`;

// ==================== 工具函数 ====================

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `emotion_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * 验证情绪类型
 */
function isValidEmotion(emotion: string): emotion is EmotionType {
  const validEmotions: EmotionType[] = [
    'happy', 'sad', 'anxious', 'angry', 'neutral',
    'excited', 'calm', 'fearful', 'confused', 'hopeful', 'grateful', 'lonely'
  ];
  return validEmotions.includes(emotion as EmotionType);
}

// ==================== 核心功能 ====================

/**
 * 分析单条消息的情绪
 * @param content 消息内容
 * @param conversationId 会话ID
 * @param messageId 消息ID
 * @returns 情绪记录
 */
export async function analyzeEmotion(
  content: string,
  conversationId: string,
  messageId: string
): Promise<EmotionRecord | null> {
  try {
    const config = await loadConfig();

    const prompt = EMOTION_ANALYSIS_PROMPT.replace('{message}', content);

    const response = await sendMessage(config, [
      { role: 'user', content: prompt }
    ]);

    // 解析JSON响应
    let result: { emotion: string; intensity: number; confidence: number };
    try {
      // 尝试提取JSON部分
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        result = JSON.parse(response);
      }
    } catch (parseError) {
      console.error('解析情绪分析结果失败:', parseError);
      console.error('原始响应:', response);
      // 返回中性情绪作为默认值
      return createEmotionRecord(conversationId, messageId, 'neutral', 0.5, 0.5);
    }

    // 验证情绪类型
    const emotion = isValidEmotion(result.emotion) ? result.emotion : 'neutral';
    const intensity = Math.max(0, Math.min(1, result.intensity || 0.5));
    const confidence = Math.max(0, Math.min(1, result.confidence || 0.5));

    return createEmotionRecord(conversationId, messageId, emotion, intensity, confidence);
  } catch (error) {
    console.error('情绪分析失败:', error);
    return null;
  }
}

/**
 * 创建情绪记录
 */
function createEmotionRecord(
  conversationId: string,
  messageId: string,
  emotion: EmotionType,
  intensity: number,
  confidence: number
): EmotionRecord {
  return {
    id: generateId(),
    conversationId,
    messageId,
    emotion,
    intensity,
    confidence,
    timestamp: Date.now(),
  };
}

/**
 * 保存情绪记录到数据库
 */
export async function saveEmotionRecord(record: EmotionRecord): Promise<boolean> {
  try {
    const db = await getDatabase();

    await db.runAsync(
      `INSERT INTO emotions (id, conversation_id, message_id, emotion, intensity, confidence, timestamp, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.conversationId,
        record.messageId,
        record.emotion,
        record.intensity,
        record.confidence,
        record.timestamp,
        new Date().toISOString()
      ]
    );

    return true;
  } catch (error) {
    console.error('保存情绪记录失败:', error);
    return false;
  }
}

/**
 * 分析并保存情绪（一步完成）
 */
export async function analyzeAndSaveEmotion(
  content: string,
  conversationId: string,
  messageId: string
): Promise<EmotionRecord | null> {
  const record = await analyzeEmotion(content, conversationId, messageId);

  if (record) {
    await saveEmotionRecord(record);
  }

  return record;
}

// ==================== 查询功能 ====================

/**
 * 获取会话的情绪记录
 */
export async function getEmotionsByConversation(
  conversationId: string,
  limit: number = 100
): Promise<EmotionRecord[]> {
  try {
    const db = await getDatabase();

    const records = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM emotions
       WHERE conversation_id = ?
       ORDER BY timestamp DESC
       LIMIT ?`,
      [conversationId, limit]
    );

    return records.map(rowToEmotionRecord);
  } catch (error) {
    console.error('查询情绪记录失败:', error);
    return [];
  }
}

/**
 * 获取指定时间范围的情感记录
 */
export async function getEmotionsByDateRange(
  conversationId: string | null,
  startTime: number,
  endTime: number
): Promise<EmotionRecord[]> {
  try {
    const db = await getDatabase();

    let query = 'SELECT * FROM emotions WHERE timestamp >= ? AND timestamp <= ?';
    const params: (string | number)[] = [startTime, endTime];

    if (conversationId) {
      query += ' AND conversation_id = ?';
      params.push(conversationId);
    }

    query += ' ORDER BY timestamp ASC';

    const records = await db.getAllAsync<Record<string, unknown>>(query, params);
    return records.map(rowToEmotionRecord);
  } catch (error) {
    console.error('查询情绪记录失败:', error);
    return [];
  }
}

/**
 * 获取情绪统计信息
 */
export async function getEmotionStats(
  conversationId: string | null,
  days: number = 7
): Promise<EmotionStats> {
  const now = Date.now();
  const startTime = now - days * 24 * 60 * 60 * 1000;

  const records = await getEmotionsByDateRange(conversationId || null, startTime, now);

  if (records.length === 0) {
    return {
      totalMessages: 0,
      emotionDistribution: getEmptyEmotionDistribution(),
      averageIntensity: 0,
      dominantEmotion: 'neutral',
      trendData: [],
    };
  }

  // 计算情绪分布
  const emotionDistribution = getEmptyEmotionDistribution();
  let totalIntensity = 0;

  records.forEach(record => {
    emotionDistribution[record.emotion]++;
    totalIntensity += record.intensity;
  });

  // 找出主导情绪
  let dominantEmotion: EmotionType = 'neutral';
  let maxCount = 0;
  Object.entries(emotionDistribution).forEach(([emotion, count]) => {
    if (count > maxCount) {
      maxCount = count;
      dominantEmotion = emotion as EmotionType;
    }
  });

  // 计算趋势数据（按天聚合）
  const trendMap = new Map<string, { emotion: EmotionType; totalIntensity: number; count: number }>();

  records.forEach(record => {
    const date = new Date(record.timestamp).toISOString().split('T')[0];
    const existing = trendMap.get(date);

    if (!existing) {
      trendMap.set(date, {
        emotion: record.emotion,
        totalIntensity: record.intensity,
        count: 1,
      });
    } else {
      existing.totalIntensity += record.intensity;
      existing.count++;
      // 简化处理：取最后一条情绪作为当天的代表情绪
      existing.emotion = record.emotion;
    }
  });

  const trendData = Array.from(trendMap.entries()).map(([date, data]) => ({
    date,
    emotion: data.emotion,
    intensity: data.totalIntensity / data.count,
  }));

  return {
    totalMessages: records.length,
    emotionDistribution,
    averageIntensity: totalIntensity / records.length,
    dominantEmotion,
    trendData,
  };
}

/**
 * 获取空的情绪分布
 */
function getEmptyEmotionDistribution(): Record<EmotionType, number> {
  return {
    happy: 0,
    sad: 0,
    anxious: 0,
    angry: 0,
    neutral: 0,
    excited: 0,
    calm: 0,
    fearful: 0,
    confused: 0,
    hopeful: 0,
    grateful: 0,
    lonely: 0,
  };
}

/**
 * 将数据库记录转换为 EmotionRecord
 */
function rowToEmotionRecord(row: Record<string, unknown>): EmotionRecord {
  return {
    id: row.id as string,
    conversationId: row.conversation_id as string,
    messageId: row.message_id as string,
    emotion: row.emotion as EmotionType,
    intensity: row.intensity as number,
    confidence: row.confidence as number,
    timestamp: row.timestamp as number,
    createdAt: row.created_at as string,
  };
}

// ==================== 便捷函数 ====================

/**
 * 获取情绪对应的中文名称
 */
export function getEmotionName(emotion: EmotionType): string {
  const names: Record<EmotionType, string> = {
    happy: '开心',
    sad: '悲伤',
    anxious: '焦虑',
    angry: '愤怒',
    neutral: '中性',
    excited: '兴奋',
    calm: '平静',
    fearful: '恐惧',
    confused: '困惑',
    hopeful: '希望',
    grateful: '感激',
    lonely: '孤独',
  };
  return names[emotion];
}

/**
 * 获取情绪对应的颜色
 */
export function getEmotionColor(emotion: EmotionType): string {
  const colors: Record<EmotionType, string> = {
    happy: '#FFD700',      // 金色
    sad: '#4169E1',        // 皇家蓝
    anxious: '#FF8C00',    // 暗橙
    angry: '#FF4500',      // 红橙色
    neutral: '#808080',    // 灰色
    excited: '#FF1493',    // 深粉红
    calm: '#87CEEB',       // 天蓝
    fearful: '#800080',    // 紫色
    confused: '#DAA520',   // 金麒麟色
    hopeful: '#32CD32',    // 绿 LimeGreen
    grateful: '#FF69B4',   // 热粉红
    lonely: '#4682B4',     // 钢蓝
  };
  return colors[emotion];
}

/**
 * 获取情绪对应的表情符号
 */
export function getEmotionEmoji(emotion: EmotionType): string {
  const emojis: Record<EmotionType, string> = {
    happy: '😊',
    sad: '😢',
    anxious: '😰',
    angry: '😠',
    neutral: '😐',
    excited: '🤩',
    calm: '😌',
    fearful: '😨',
    confused: '😕',
    hopeful: '🌟',
    grateful: '🙏',
    lonely: '😔',
  };
  return emojis[emotion];
}
