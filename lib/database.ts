import * as SQLite from 'expo-sqlite';

// 数据库文件名
const DATABASE_NAME = 'messages.db';

// 数据库连接实例
let db: SQLite.SQLiteDatabase | null = null;

// 数据库初始化的 Promise 缓存，用于避免竞态条件
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * 初始化数据库连接
 * 如果数据库不存在，会自动创建
 * 使用 Promise 缓存避免并行调用导致的竞态条件
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  // 如果已有数据库实例，直接返回
  if (db) {
    return db;
  }

  // 如果已有初始化中的 Promise，返回该 Promise
  if (initPromise) {
    return initPromise;
  }

  // 创建初始化 Promise 并缓存
  initPromise = doInitDatabase();

  try {
    db = await initPromise;
    return db;
  } finally {
    // 初始化完成后清除 Promise 缓存
    initPromise = null;
  }
}

/**
 * 实际执行数据库初始化
 */
async function doInitDatabase(): Promise<SQLite.SQLiteDatabase> {

  try {
    // 打开或创建数据库
    db = await SQLite.openDatabaseAsync(DATABASE_NAME);

    // 创建消息表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY NOT NULL,
        conversation_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('user', 'ai')),
        content TEXT NOT NULL,
        reasoning TEXT,
        timestamp INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
    `);

    // 数据库迁移：检查并添加缺失的列
    await migrateDatabase(db);

    // 创建情绪统计表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS emotions (
        id TEXT PRIMARY KEY NOT NULL,
        conversation_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        emotion TEXT NOT NULL,
        intensity REAL DEFAULT 0.5,
        confidence REAL DEFAULT 0.5,
        timestamp INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_emotions_conversation ON emotions(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_emotions_timestamp ON emotions(timestamp);
    `);

    // 创建会话表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT,
        last_message TEXT,
        last_message_at INTEGER,
        message_count INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_updated ON sessions(updated_at);
    `);

    // 创建记忆元数据表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS memory_meta (
        id TEXT PRIMARY KEY NOT NULL,
        memory_id TEXT NOT NULL,
        memory_type TEXT NOT NULL CHECK(memory_type IN ('fact', 'preference', 'event', 'relationship')),
        content TEXT NOT NULL,
        importance REAL DEFAULT 0.5,
        access_count INTEGER DEFAULT 0,
        last_accessed INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_memory_meta_type ON memory_meta(memory_type);
      CREATE INDEX IF NOT EXISTS idx_memory_meta_importance ON memory_meta(importance);
      CREATE INDEX IF NOT EXISTS idx_memory_meta_access ON memory_meta(last_accessed);
    `);

    // 创建记忆访问记录表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS memory_access (
        id TEXT PRIMARY KEY NOT NULL,
        memory_id TEXT NOT NULL,
        session_id TEXT,
        access_type TEXT NOT NULL CHECK(access_type IN ('read', 'write', 'update', 'delete')),
        access_reason TEXT,
        timestamp INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_memory_access_memory ON memory_access(memory_id);
      CREATE INDEX IF NOT EXISTS idx_memory_access_session ON memory_access(session_id);
      CREATE INDEX IF NOT EXISTS idx_memory_access_timestamp ON memory_access(timestamp);
    `);

    // 创建令牌使用统计表
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS token_usage (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT,
        conversation_id TEXT NOT NULL,
        model TEXT NOT NULL,
        prompt_tokens INTEGER DEFAULT 0,
        completion_tokens INTEGER DEFAULT 0,
        total_tokens INTEGER DEFAULT 0,
        cost REAL DEFAULT 0,
        timestamp INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_token_usage_conversation ON token_usage(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_token_usage_session ON token_usage(session_id);
      CREATE INDEX IF NOT EXISTS idx_token_usage_timestamp ON token_usage(timestamp);
    `);

    return db;
  } catch (error) {
    console.error('数据库初始化失败:', error);
    throw error;
  }
}

/**
 * 数据库迁移：添加缺失的列
 */
async function migrateDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  try {
    // 检查 reasoning 列是否存在
    const tableInfo = await database.getAllAsync<{ name: string }>('PRAGMA table_info(messages)');
    const columnNames = tableInfo.map(col => col.name);

    // 如果 reasoning 列不存在，添加它
    if (!columnNames.includes('reasoning')) {
      await database.execAsync('ALTER TABLE messages ADD COLUMN reasoning TEXT');
    }
  } catch (error) {
    console.error('[Migration] 数据库迁移失败:', error);
  }
}

/**
 * 获取数据库实例
 * 如果数据库未初始化，会先初始化
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    return await initDatabase();
  }
  return db;
}

/**
 * 关闭数据库连接
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}

/**
 * 删除数据库（用于清理数据）
 */
export async function deleteDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
  // expo-sqlite 会自动管理数据库文件，无需手动删除
}
