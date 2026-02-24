import { Message, MessageRole } from './chat';
import { getDatabase } from './database';

// ==================== 数据库锁机制 ====================

// 数据库操作队列，确保串行执行避免锁定
let dbQueue: Promise<unknown> = Promise.resolve();

/**
 * 使用队列确保数据库操作串行执行
 */
function enqueueDbOperation<T>(operation: () => Promise<T>): Promise<T> {
  dbQueue = dbQueue.then(async () => {
    return await operation();
  });
  return dbQueue as Promise<T>;
}

// ==================== 类型定义 ====================

// 存储的消息类型（包含会话ID）
export interface StoredMessage extends Message {
  conversationId: string;
  createdAt: Date;
}

// 消息查询参数
export interface MessageQueryParams {
  conversationId: string;
  limit?: number;
  offset?: number;
}

// 消息分页结果
export interface MessagePageResult {
  messages: StoredMessage[];
  total: number;
  hasMore: boolean;
}

// ==================== 辅助函数 ====================

/**
 * 将数据库记录转换为 StoredMessage
 */
function rowToMessage(row: Record<string, unknown>): StoredMessage {
  return {
    id: row.id as string,
    conversationId: row.conversation_id as string,
    role: row.role as MessageRole,
    content: row.content as string,
    reasoning: row.reasoning as string | undefined,
    timestamp: new Date(row.timestamp as number),
    createdAt: row.created_at ? new Date(row.created_at as string) : new Date(row.timestamp as number),
  };
}

// ==================== 消息存储接口 ====================

/**
 * 添加消息到数据库
 * @param message 消息对象（需包含 conversationId）
 * @returns 添加成功返回 true
 */
export async function addMessage(message: StoredMessage): Promise<boolean> {
  return enqueueDbOperation(async () => {
    const db = await getDatabase();

    try {
      const timestamp = message.timestamp instanceof Date
        ? message.timestamp.getTime()
        : Date.now();

      const createdAt = message.createdAt instanceof Date
        ? message.createdAt.toISOString()
        : new Date().toISOString();

      await db.runAsync(
        `INSERT INTO messages (id, conversation_id, role, content, reasoning, timestamp, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [message.id, message.conversationId, message.role, message.content, message.reasoning || null, timestamp, createdAt]
      );

      return true;
    } catch (error) {
      console.error('添加消息失败:', error);
      return false;
    }
  });
}

/**
 * 批量添加消息
 * @param messages 消息数组
 * @returns 成功添加的数量
 */
export async function addMessages(messages: StoredMessage[]): Promise<number> {
  return enqueueDbOperation(async () => {
    const db = await getDatabase();

    try {
      let count = 0;

      for (const message of messages) {
        const timestamp = message.timestamp instanceof Date
          ? message.timestamp.getTime()
          : Date.now();

        const createdAt = message.createdAt instanceof Date
          ? message.createdAt.toISOString()
          : new Date().toISOString();

        await db.runAsync(
          `INSERT INTO messages (id, conversation_id, role, content, reasoning, timestamp, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [message.id, message.conversationId, message.role, message.content, message.reasoning || null, timestamp, createdAt]
        );
        count++;
      }

      return count;
    } catch (error) {
      console.error('批量添加消息失败:', error);
      return 0;
    }
  });
}

/**
 * 根据ID获取单条消息
 * @param id 消息ID
 * @returns 消息对象，不存在则返回 null
 */
export async function getMessageById(id: string): Promise<StoredMessage | null> {
  const db = await getDatabase();

  try {
    const result = await db.getFirstAsync<Record<string, unknown>>(
      'SELECT * FROM messages WHERE id = ?',
      [id]
    );

    if (result) {
      return rowToMessage(result);
    }
    return null;
  } catch (error) {
    console.error('获取消息失败:', error);
    return null;
  }
}

/**
 * 查询会话消息（支持分页）
 * @param params 查询参数
 * @returns 分页结果
 */
export async function getMessagesByConversation(params: MessageQueryParams): Promise<MessagePageResult> {
  const db = await getDatabase();
  const { conversationId, limit = 50, offset = 0 } = params;

  try {
    // 获取总数
    const countResult = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages WHERE conversation_id = ?',
      [conversationId]
    );
    const total = countResult?.count || 0;

    // 获取消息列表（按时间正序排列）
    const messages = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM messages
       WHERE conversation_id = ?
       ORDER BY timestamp ASC
       LIMIT ? OFFSET ?`,
      [conversationId, limit, offset]
    );

    const hasMore = offset + messages.length < total;

    return {
      messages: messages.map(rowToMessage),
      total,
      hasMore,
    };
  } catch (error) {
    console.error('查询消息失败:', error);
    return {
      messages: [],
      total: 0,
      hasMore: false,
    };
  }
}

/**
 * 获取会话的最新消息
 * @param conversationId 会话ID
 * @param limit 返回数量限制
 * @returns 消息数组
 */
export async function getLatestMessages(conversationId: string, limit: number = 50): Promise<StoredMessage[]> {
  const db = await getDatabase();

  try {
    const messages = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM messages
       WHERE conversation_id = ?
       ORDER BY timestamp DESC
       LIMIT ?`,
      [conversationId, limit]
    );

    // 按时间正序返回（最新的在最后）
    return messages.map(rowToMessage).reverse();
  } catch (error) {
    console.error('获取最新消息失败:', error);
    return [];
  }
}

/**
 * 更新消息内容
 * @param id 消息ID
 * @param content 新的内容
 * @returns 更新成功返回 true
 */
export async function updateMessage(id: string, content: string): Promise<boolean> {
  const db = await getDatabase();

  try {
    const result = await db.runAsync(
      'UPDATE messages SET content = ? WHERE id = ?',
      [content, id]
    );

    return result.changes > 0;
  } catch (error) {
    console.error('更新消息失败:', error);
    return false;
  }
}

/**
 * 删除消息
 * @param id 消息ID
 * @returns 删除成功返回 true
 */
export async function deleteMessage(id: string): Promise<boolean> {
  const db = await getDatabase();

  try {
    const result = await db.runAsync(
      'DELETE FROM messages WHERE id = ?',
      [id]
    );

    return result.changes > 0;
  } catch (error) {
    console.error('删除消息失败:', error);
    return false;
  }
}

/**
 * 删除会话的所有消息
 * @param conversationId 会话ID
 * @returns 删除的消息数量
 */
export async function deleteMessagesByConversation(conversationId: string): Promise<number> {
  const db = await getDatabase();

  try {
    // 先获取删除的数量
    const countResult = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages WHERE conversation_id = ?',
      [conversationId]
    );
    const count = countResult?.count || 0;

    // 执行删除
    await db.runAsync(
      'DELETE FROM messages WHERE conversation_id = ?',
      [conversationId]
    );

    return count;
  } catch (error) {
    console.error('删除会话消息失败:', error);
    return 0;
  }
}

/**
 * 搜索消息内容
 * @param conversationId 会话ID（可选，不提供则搜索所有会话）
 * @param keyword 搜索关键词
 * @param limit 返回数量限制
 * @returns 匹配的消息数组
 */
export async function searchMessages(
  conversationId: string | null,
  keyword: string,
  limit: number = 50
): Promise<StoredMessage[]> {
  const db = await getDatabase();

  try {
    let query = 'SELECT * FROM messages WHERE content LIKE ?';
    const params: (string | number)[] = [`%${keyword}%`];

    if (conversationId) {
      query += ' AND conversation_id = ?';
      params.push(conversationId);
    }

    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(limit);

    const messages = await db.getAllAsync<Record<string, unknown>>(query, params);
    return messages.map(rowToMessage);
  } catch (error) {
    console.error('搜索消息失败:', error);
    return [];
  }
}

/**
 * 获取会话消息数量
 * @param conversationId 会话ID
 * @returns 消息数量
 */
export async function getMessageCount(conversationId: string): Promise<number> {
  const db = await getDatabase();

  try {
    const result = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages WHERE conversation_id = ?',
      [conversationId]
    );
    return result?.count || 0;
  } catch (error) {
    console.error('获取消息数量失败:', error);
    return 0;
  }
}

/**
 * 清空所有消息（谨慎使用）
 * @returns 删除的消息数量
 */
export async function clearAllMessages(): Promise<number> {
  const db = await getDatabase();

  try {
    // 先获取删除的数量
    const countResult = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages'
    );
    const count = countResult?.count || 0;

    // 执行删除
    await db.runAsync('DELETE FROM messages');

    return count;
  } catch (error) {
    console.error('清空消息失败:', error);
    return 0;
  }
}

// ==================== 便捷函数 ====================

/**
 * 从 Message 创建 StoredMessage
 * @param message 原始消息
 * @param conversationId 会话ID
 * @returns 包含会话ID的存储消息
 */
export function createStoredMessage(message: Message, conversationId: string): StoredMessage {
  return {
    ...message,
    conversationId,
    createdAt: message.timestamp,
  };
}
