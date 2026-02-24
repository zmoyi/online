import * as SQLite from 'expo-sqlite';

// ==================== 常量定义 ====================

const DATABASE_NAME = 'sessions.db';

// ==================== 类型定义 ====================

// 会话状态
export type SessionStatus = 'active' | 'archived' | 'deleted';

// 会话信息
export interface Session {
  id: string;
  title: string;
  description?: string;
  status: SessionStatus;
  createdAt: Date;
  updatedAt: Date;
  lastMessageAt?: Date;
  messageCount: number;
  // 共享记忆和人格配置
  shareMemory: boolean;  // 是否共享长期记忆
  sharePersonality: boolean;  // 是否共享人格设置
}

// 会话创建参数
export interface CreateSessionParams {
  title: string;
  description?: string;
  shareMemory?: boolean;
  sharePersonality?: boolean;
}

// 会话更新参数
export interface UpdateSessionParams {
  title?: string;
  description?: string;
  status?: SessionStatus;
  shareMemory?: boolean;
  sharePersonality?: boolean;
}

// ==================== 数据库实例 ====================

let db: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * 初始化会话数据库
 */
async function initSessionDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) {
    return db;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = doInitSessionDb();
  db = await initPromise;
  initPromise = null;
  return db;
}

async function doInitSessionDb(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);

  // 创建会话表
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'archived', 'deleted')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_message_at TEXT,
      message_count INTEGER DEFAULT 0,
      share_memory INTEGER DEFAULT 1,
      share_personality INTEGER DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
    CREATE INDEX IF NOT EXISTS idx_sessions_updated ON sessions(updated_at);
  `);

  return database;
}

/**
 * 获取会话数据库实例
 */
async function getSessionDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    return await initSessionDatabase();
  }
  return db;
}

// ==================== 辅助函数 ====================

/**
 * 生成会话ID
 */
function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * 行数据转换为会话对象
 */
function rowToSession(row: Record<string, unknown>): Session {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string | undefined,
    status: row.status as SessionStatus,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
    lastMessageAt: row.last_message_at ? new Date(row.last_message_at as string) : undefined,
    messageCount: row.message_count as number,
    shareMemory: (row.share_memory as number) === 1,
    sharePersonality: (row.share_personality as number) === 1,
  };
}

// ==================== 会话 CRUD 操作 ====================

/**
 * 创建新会话
 */
export async function createSession(params: CreateSessionParams): Promise<Session> {
  const database = await getSessionDatabase();
  const now = new Date();

  const session: Session = {
    id: generateSessionId(),
    title: params.title,
    description: params.description,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
    shareMemory: params.shareMemory ?? true,
    sharePersonality: params.sharePersonality ?? true,
  };

  await database.runAsync(
    `INSERT INTO sessions (id, title, description, status, created_at, updated_at, last_message_at, message_count, share_memory, share_personality)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.title,
      session.description || null,
      session.status,
      session.createdAt.toISOString(),
      session.updatedAt.toISOString(),
      session.lastMessageAt?.toISOString() || null,
      session.messageCount,
      session.shareMemory ? 1 : 0,
      session.sharePersonality ? 1 : 0,
    ]
  );

  console.log('[SessionManager] 创建会话:', session.id, session.title);
  return session;
}

/**
 * 获取会话详情
 */
export async function getSession(id: string): Promise<Session | null> {
  const database = await getSessionDatabase();

  try {
    const result = await database.getFirstAsync<Record<string, unknown>>(
      'SELECT * FROM sessions WHERE id = ?',
      [id]
    );

    if (result) {
      return rowToSession(result);
    }
    return null;
  } catch (error) {
    console.error('[SessionManager] 获取会话失败:', error);
    return null;
  }
}

/**
 * 获取所有活动会话
 */
export async function getActiveSessions(): Promise<Session[]> {
  const database = await getSessionDatabase();

  try {
    const results = await database.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM sessions
       WHERE status = 'active'
       ORDER BY updated_at DESC`
    );

    return results.map(rowToSession);
  } catch (error) {
    console.error('[SessionManager] 获取活动会话失败:', error);
    return [];
  }
}

/**
 * 获取所有会话（包括归档的）
 */
export async function getAllSessions(): Promise<Session[]> {
  const database = await getSessionDatabase();

  try {
    const results = await database.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM sessions
       WHERE status != 'deleted'
       ORDER BY updated_at DESC`
    );

    return results.map(rowToSession);
  } catch (error) {
    console.error('[SessionManager] 获取所有会话失败:', error);
    return [];
  }
}

/**
 * 更新会话
 */
export async function updateSession(id: string, params: UpdateSessionParams): Promise<Session | null> {
  const database = await getSessionDatabase();
  const existing = await getSession(id);

  if (!existing) {
    return null;
  }

  const now = new Date();
  const updated: Session = {
    ...existing,
    ...params,
    updatedAt: now,
  };

  await database.runAsync(
    `UPDATE sessions
     SET title = ?, description = ?, status = ?, updated_at = ?, share_memory = ?, share_personality = ?
     WHERE id = ?`,
    [
      updated.title,
      updated.description || null,
      updated.status,
      updated.updatedAt.toISOString(),
      updated.shareMemory ? 1 : 0,
      updated.sharePersonality ? 1 : 0,
      id,
    ]
  );

  console.log('[SessionManager] 更新会话:', id);
  return updated;
}

/**
 * 删除会话（软删除）
 */
export async function deleteSession(id: string): Promise<boolean> {
  const database = await getSessionDatabase();

  try {
    await database.runAsync(
      `UPDATE sessions SET status = 'deleted', updated_at = ? WHERE id = ?`,
      [new Date().toISOString(), id]
    );
    console.log('[SessionManager] 删除会话:', id);
    return true;
  } catch (error) {
    console.error('[SessionManager] 删除会话失败:', error);
    return false;
  }
}

/**
 * 归档会话
 */
export async function archiveSession(id: string): Promise<Session | null> {
  return await updateSession(id, { status: 'archived' });
}

/**
 * 恢复会话
 */
export async function restoreSession(id: string): Promise<Session | null> {
  return await updateSession(id, { status: 'active' });
}

// ==================== 会话消息统计 ====================

/**
 * 更新会话消息计数和最后消息时间
 */
export async function updateSessionMessageCount(id: string, increment: boolean = true): Promise<void> {
  const database = await getSessionDatabase();
  const now = new Date().toISOString();

  if (increment) {
    await database.runAsync(
      `UPDATE sessions
       SET message_count = message_count + 1, last_message_at = ?, updated_at = ?
       WHERE id = ?`,
      [now, now, id]
    );
  } else {
    await database.runAsync(
      `UPDATE sessions
       SET message_count = MAX(0, message_count - 1), updated_at = ?
       WHERE id = ?`,
      [now, id]
    );
  }
}

/**
 * 获取会话消息数量
 */
export async function getSessionMessageCount(id: string): Promise<number> {
  const database = await getSessionDatabase();

  try {
    const result = await database.getFirstAsync<{ count: number }>(
      'SELECT message_count FROM sessions WHERE id = ?',
      [id]
    );
    return result?.count || 0;
  } catch (error) {
    console.error('[SessionManager] 获取消息计数失败:', error);
    return 0;
  }
}

// ==================== 会话切换机制 ====================

// 当前活动会话缓存
let currentSessionId: string | null = null;
let currentSession: Session | null = null;

/**
 * 设置当前活动会话
 */
export async function setCurrentSession(id: string): Promise<Session | null> {
  const session = await getSession(id);

  if (session && session.status === 'active') {
    currentSessionId = id;
    currentSession = session;
    console.log('[SessionManager] 切换到会话:', id, session.title);
    return session;
  }

  console.warn('[SessionManager] 会话不存在或已归档:', id);
  return null;
}

/**
 * 获取当前活动会话
 */
export function getCurrentSession(): Session | null {
  return currentSession;
}

/**
 * 获取当前会话ID
 */
export function getCurrentSessionId(): string | null {
  return currentSessionId;
}

/**
 * 清除当前会话（退出当前会话）
 */
export function clearCurrentSession(): void {
  currentSessionId = null;
  currentSession = null;
  console.log('[SessionManager] 已清除当前会话');
}

/**
 * 获取或创建默认会话
 * 如果没有活动会话，创建一个默认会话
 */
export async function getOrCreateDefaultSession(): Promise<Session> {
  const sessions = await getActiveSessions();

  if (sessions.length > 0) {
    // 返回最新的活动会话
    const latestSession = sessions[0];
    if (!currentSessionId) {
      await setCurrentSession(latestSession.id);
    }
    return latestSession;
  }

  // 创建新的默认会话
  const defaultSession = await createSession({
    title: '默认对话',
    description: '第一个会话',
    shareMemory: true,
    sharePersonality: true,
  });

  await setCurrentSession(defaultSession.id);
  return defaultSession;
}

// ==================== 共享记忆和人格 ====================

/**
 * 获取当前会话的共享记忆设置
 */
export function getShareMemorySetting(): boolean {
  return currentSession?.shareMemory ?? true;
}

/**
 * 获取当前会话的共享人格设置
 */
export function getSharePersonalitySetting(): boolean {
  return currentSession?.sharePersonality ?? true;
}

/**
 * 更新当前会话的共享记忆设置
 */
export async function updateShareMemorySetting(share: boolean): Promise<boolean> {
  if (!currentSessionId) {
    return false;
  }

  const result = await updateSession(currentSessionId, { shareMemory: share });
  if (result) {
    currentSession = result;
  }
  return !!result;
}

/**
 * 更新当前会话的共享人格设置
 */
export async function updateSharePersonalitySetting(share: boolean): Promise<boolean> {
  if (!currentSessionId) {
    return false;
  }

  const result = await updateSession(currentSessionId, { sharePersonality: share });
  if (result) {
    currentSession = result;
  }
  return !!result;
}

// ==================== 会话搜索 ====================

/**
 * 搜索会话（按标题）
 */
export async function searchSessions(keyword: string): Promise<Session[]> {
  const database = await getSessionDatabase();

  try {
    const results = await database.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM sessions
       WHERE status != 'deleted' AND (title LIKE ? OR description LIKE ?)
       ORDER BY updated_at DESC`,
      [`%${keyword}%`, `%${keyword}%`]
    );

    return results.map(rowToSession);
  } catch (error) {
    console.error('[SessionManager] 搜索会话失败:', error);
    return [];
  }
}

// ==================== 清理功能 ====================

/**
 * 彻底删除会话（从数据库中移除）
 */
export async function permanentlyDeleteSession(id: string): Promise<boolean> {
  const database = await getSessionDatabase();

  try {
    // 注意：这会同时删除会话中的消息，但不会删除共享的记忆文件
    await database.runAsync('DELETE FROM sessions WHERE id = ?', [id]);

    if (currentSessionId === id) {
      clearCurrentSession();
    }

    console.log('[SessionManager] 永久删除会话:', id);
    return true;
  } catch (error) {
    console.error('[SessionManager] 永久删除会话失败:', error);
    return false;
  }
}

/**
 * 清理归档的会话
 */
export async function cleanArchivedSessions(): Promise<number> {
  const database = await getSessionDatabase();

  try {
    const result = await database.runAsync(
      'DELETE FROM sessions WHERE status = ?',
      ['archived']
    );

    console.log('[SessionManager] 清理归档会话:', result.changes);
    return result.changes;
  } catch (error) {
    console.error('[SessionManager] 清理归档会话失败:', error);
    return 0;
  }
}

// ==================== 导出功能 ====================

/**
 * 导出所有会话数据
 */
export async function exportSessionsData(): Promise<string> {
  const sessions = await getAllSessions();

  const exportData = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    sessions: sessions.map(s => ({
      id: s.id,
      title: s.title,
      description: s.description,
      status: s.status,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      lastMessageAt: s.lastMessageAt?.toISOString(),
      messageCount: s.messageCount,
    })),
  };

  return JSON.stringify(exportData, null, 2);
}
