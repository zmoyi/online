# Online - 实现细节文档

> 版本：V1.1 | 日期：2026年2月

---

## 一、项目初始化

### 1.1 创建Expo项目

```bash
# 创建项目
npx create-expo-app Online --template expo-template-blank-typescript

# 进入项目目录
cd Online

# 安装核心依赖
npx expo install expo-sqlite expo-secure-store expo-file-system expo-document-picker expo-sharing
```

### 1.2 安装依赖包

```bash
# 状态管理
bun add zustand

# AI SDK
bun add ai @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google

# UI组件
bun add react-native-paper react-native-safe-area-context

# 导航
npx expo install expo-router

# 工具库
bun add uuid date-fns
```

### 1.3 项目目录结构

```
Online/
├── app/                      # Expo Router页面
│   ├── _layout.tsx
│   ├── index.tsx             # 首页/对话页
│   ├── sessions.tsx          # 会话列表
│   ├── memory.tsx            # 记忆查看
│   ├── personality.tsx       # 人格画像
│   ├── emotion.tsx           # 情绪统计
│   └── settings/
│       ├── index.tsx         # 设置首页
│       ├── api-config.tsx    # API配置
│       └── export.tsx        # 数据导出
├── src/
│   ├── components/           # UI组件
│   │   ├── ChatBubble.tsx
│   │   ├── MessageInput.tsx
│   │   ├── MemoryCard.tsx
│   │   └── PersonalityRadar.tsx
│   ├── services/             # 业务服务
│   │   ├── agent/
│   │   │   ├── AgentManager.ts
│   │   │   ├── ChatAgent.ts
│   │   │   ├── MemoryAgent.ts
│   │   │   ├── PersonalityAgent.ts
│   │   │   ├── EmotionAgent.ts
│   │   │   └── SummaryAgent.ts
│   │   ├── memory/
│   │   │   ├── MemoryService.ts
│   │   │   └── ForgettingCurve.ts
│   │   ├── personality/
│   │   │   └── PersonalityService.ts
│   │   └── session/
│   │       └── SessionService.ts
│   ├── store/                # 状态管理
│   │   ├── chatStore.ts
│   │   ├── sessionStore.ts
│   │   ├── memoryStore.ts
│   │   ├── personalityStore.ts
│   │   └── settingsStore.ts
│   ├── database/             # 数据库
│   │   ├── database.ts
│   │   ├── migrations/
│   │   └── repositories/
│   │       ├── MessageRepository.ts
│   │       ├── MemoryRepository.ts
│   │       ├── SessionRepository.ts
│   │       └── EmotionRepository.ts
│   ├── utils/                # 工具函数
│   │   ├── fileSystem.ts
│   │   ├── crypto.ts
│   │   └── formatters.ts
│   ├── types/                # 类型定义
│   │   ├── message.ts
│   │   ├── memory.ts
│   │   ├── personality.ts
│   │   └── api.ts
│   └── constants/            # 常量
│       └── config.ts
├── assets/                   # 静态资源
├── app.json
├── tsconfig.json
└── package.json
```

---

## 二、数据库实现

### 2.1 数据库初始化

```typescript
// src/database/database.ts
import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  
  db = await SQLite.openDatabaseAsync('online.db');
  
  // 执行迁移
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      token_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS memory_meta (
      id TEXT PRIMARY KEY,
      file_path TEXT NOT NULL,
      chunk_id TEXT NOT NULL,
      chunk_text TEXT NOT NULL,
      chunk_index INTEGER,
      line_start INTEGER,
      line_end INTEGER,
      token_count INTEGER,
      memory_type TEXT DEFAULT 'daily',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(file_path, chunk_id)
    );
    
    CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(
      chunk_text,
      file_path,
      content='memory_meta',
      content_rowid='rowid'
    );
    
    CREATE TABLE IF NOT EXISTS memory_access (
      id TEXT PRIMARY KEY,
      meta_id TEXT NOT NULL,
      access_count INTEGER DEFAULT 0,
      last_accessed DATETIME,
      weight REAL DEFAULT 1.0,
      FOREIGN KEY (meta_id) REFERENCES memory_meta(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS emotion_stats (
      id TEXT PRIMARY KEY,
      date DATE NOT NULL,
      emotion_type TEXT NOT NULL,
      intensity_avg REAL,
      count INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(date, emotion_type)
    );
    
    CREATE TABLE IF NOT EXISTS token_usage (
      id TEXT PRIMARY KEY,
      model_name TEXT NOT NULL,
      input_tokens INTEGER DEFAULT 0,
      output_tokens INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS api_configs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      base_url TEXT,
      model_name TEXT NOT NULL,
      is_primary INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
    CREATE INDEX IF NOT EXISTS idx_memory_meta_file ON memory_meta(file_path);
    CREATE INDEX IF NOT EXISTS idx_memory_meta_type ON memory_meta(memory_type);
    CREATE INDEX IF NOT EXISTS idx_memory_access_weight ON memory_access(weight);
  `);
  
  return db;
};

export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!db) throw new Error('Database not initialized');
  return db;
};
```

### 2.2 消息仓库

```typescript
// src/database/repositories/MessageRepository.ts
import { v4 as uuid } from 'uuid';
import { getDatabase } from '../database';
import { Message, MessageRole } from '@/types/message';

export class MessageRepository {
  async create(sessionId: string, role: MessageRole, content: string, tokenCount = 0): Promise<Message> {
    const db = getDatabase();
    const id = uuid();
    
    await db.runAsync(
      `INSERT INTO messages (id, session_id, role, content, token_count) VALUES (?, ?, ?, ?, ?)`,
      [id, sessionId, role, content, tokenCount]
    );
    
    // 更新会话时间
    await db.runAsync(
      `UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [sessionId]
    );
    
    return { id, sessionId, role, content, tokenCount, createdAt: new Date() };
  }

  async getBySession(sessionId: string, limit = 100, offset = 0): Promise<Message[]> {
    const db = getDatabase();
    const results = await db.getAllAsync<Message>(
      `SELECT * FROM messages WHERE session_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [sessionId, limit, offset]
    );
    return results.reverse();
  }

  async countBySession(sessionId: string): Promise<number> {
    const db = getDatabase();
    const result = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM messages WHERE session_id = ?`,
      [sessionId]
    );
    return result?.count ?? 0;
  }

  async getRecentMessages(sessionId: string, limit: number): Promise<Message[]> {
    const db = getDatabase();
    const results = await db.getAllAsync<Message>(
      `SELECT * FROM messages WHERE session_id = ? ORDER BY created_at DESC LIMIT ?`,
      [sessionId, limit]
    );
    return results.reverse();
  }
}
```

### 2.3 记忆仓库

```typescript
// src/database/repositories/MemoryRepository.ts
import { v4 as uuid } from 'uuid';
import { getDatabase } from '../database';
import { MemoryMeta, MemoryType } from '@/types/memory';

export class MemoryRepository {
  async createChunk(meta: Omit<MemoryMeta, 'id' | 'createdAt'>): Promise<MemoryMeta> {
    const db = getDatabase();
    const id = uuid();
    
    await db.runAsync(
      `INSERT INTO memory_meta (id, file_path, chunk_id, chunk_text, chunk_index, line_start, line_end, token_count, memory_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, meta.filePath, meta.chunkId, meta.chunkText, meta.chunkIndex, meta.lineStart, meta.lineEnd, meta.tokenCount, meta.memoryType]
    );
    
    // 创建访问记录
    await db.runAsync(
      `INSERT INTO memory_access (id, meta_id) VALUES (?, ?)`,
      [uuid(), id]
    );
    
    return { id, ...meta, createdAt: new Date() };
  }

  async deleteByFile(filePath: string): Promise<void> {
    const db = getDatabase();
    await db.runAsync(
      `DELETE FROM memory_meta WHERE file_path = ?`,
      [filePath]
    );
  }

  async search(query: string, limit = 5, memoryType?: MemoryType): Promise<MemoryMeta[]> {
    const db = getDatabase();
    
    // 提取关键词
    const keywords = this.extractKeywords(query);
    const ftsQuery = keywords.join(' OR ');
    
    let sql = `
      SELECT m.*, a.weight, a.access_count
      FROM memory_meta m
      JOIN memory_fts fts ON m.chunk_text = fts.chunk_text
      LEFT JOIN memory_access a ON m.id = a.meta_id
      WHERE memory_fts MATCH ?
    `;
    
    const params: any[] = [ftsQuery];
    
    if (memoryType) {
      sql += ` AND m.memory_type = ?`;
      params.push(memoryType);
    }
    
    sql += ` ORDER BY bm25(memory_fts) LIMIT ?`;
    params.push(limit);
    
    return db.getAllAsync<MemoryMeta>(sql, params);
  }

  async updateAccess(id: string): Promise<void> {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE memory_access SET access_count = access_count + 1, last_accessed = CURRENT_TIMESTAMP WHERE meta_id = ?`,
      [id]
    );
  }

  async updateWeight(id: string, weight: number): Promise<void> {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE memory_access SET weight = ? WHERE meta_id = ?`,
      [weight, id]
    );
  }

  async getForForgetting(threshold: number): Promise<MemoryMeta[]> {
    const db = getDatabase();
    return db.getAllAsync<MemoryMeta>(
      `SELECT m.*, a.weight FROM memory_meta m JOIN memory_access a ON m.id = a.meta_id WHERE a.weight < ? ORDER BY a.weight ASC`,
      [threshold]
    );
  }

  private extractKeywords(query: string): string[] {
    const words = query
      .toLowerCase()
      .replace(/[^\w\s\u4e00-\u9fa5]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 1);
    
    const stopWords = new Set(['的', '了', '是', '在', '我', '你', '他', '她', '它', 'the', 'a', 'an', 'is', 'are']);
    return words.filter(w => !stopWords.has(w));
  }
}
```

---

## 三、Agent实现

### 3.1 Agent管理器

```typescript
// src/services/agent/AgentManager.ts
import { ChatAgent } from './ChatAgent';
import { MemoryAgent } from './MemoryAgent';
import { PersonalityAgent } from './PersonalityAgent';
import { EmotionAgent } from './EmotionAgent';
import { SummaryAgent } from './SummaryAgent';
import { useSettingsStore } from '@/store/settingsStore';

export class AgentManager {
  private chatAgent: ChatAgent;
  private memoryAgent: MemoryAgent;
  private personalityAgent: PersonalityAgent;
  private emotionAgent: EmotionAgent;
  private summaryAgent: SummaryAgent;
  
  private messageCount = 0;
  private readonly MEMORY_THRESHOLD = 20;
  private readonly SUMMARY_THRESHOLD = 50;
  private readonly EMOTION_THRESHOLD = 100;

  constructor() {
    this.chatAgent = new ChatAgent();
    this.memoryAgent = new MemoryAgent();
    this.personalityAgent = new PersonalityAgent();
    this.emotionAgent = new EmotionAgent();
    this.summaryAgent = new SummaryAgent();
  }

  async chat(sessionId: string, userMessage: string): Promise<string> {
    // 1. 主对话
    const response = await this.chatAgent.sendMessage(sessionId, userMessage);
    
    // 2. 人格分析（每轮）
    await this.personalityAgent.analyze(userMessage, response);
    
    // 3. 计数器更新
    this.messageCount += 2; // 用户消息 + AI回复
    
    // 4. 记忆分析（每20轮）
    if (this.messageCount >= this.MEMORY_THRESHOLD) {
      await this.memoryAgent.analyze(sessionId);
      this.messageCount = 0;
    }
    
    // 5. 摘要生成（每50轮）
    const totalMessages = await this.getTotalMessages(sessionId);
    if (totalMessages % this.SUMMARY_THRESHOLD === 0) {
      await this.summaryAgent.generate(sessionId);
    }
    
    // 6. 情绪分析（每100轮）
    if (totalMessages % this.EMOTION_THRESHOLD === 0) {
      await this.emotionAgent.analyze(sessionId);
    }
    
    return response;
  }

  private async getTotalMessages(sessionId: string): Promise<number> {
    const repo = new MessageRepository();
    return repo.countBySession(sessionId);
  }
}
```

### 3.2 主对话Agent

```typescript
// src/services/agent/ChatAgent.ts
import { generateText, tool } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { MessageRepository } from '@/database/repositories/MessageRepository';
import { MemoryRepository } from '@/database/repositories/MemoryRepository';
import { useSettingsStore } from '@/store/settingsStore';
import { usePersonalityStore } from '@/store/personalityStore';
import * as FS from 'expo-file-system';
import { z } from 'zod';

export class ChatAgent {
  private messageRepo = new MessageRepository();
  private memoryRepo = new MemoryRepository();

  async sendMessage(sessionId: string, userMessage: string): Promise<string> {
    // 1. 获取配置
    const config = await useSettingsStore.getState().getPrimaryConfig();
    const personality = usePersonalityStore.getState().currentPersonality;
    
    // 2. 创建Provider
    const provider = this.createProvider(config);
    
    // 3. 获取对话历史
    const history = await this.messageRepo.getRecentMessages(sessionId, 20);
    
    // 4. 构建消息
    const messages = [
      { role: 'system', content: this.buildSystemPrompt(personality) },
      ...history.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage }
    ];
    
    // 5. 定义工具
    const tools = {
      memory_search: tool({
        description: '关键词搜索记忆',
        parameters: z.object({
          query: z.string().describe('搜索关键词'),
          limit: z.number().optional().default(5)
        }),
        execute: async ({ query, limit }) => {
          const results = await this.memoryRepo.search(query, limit);
          // 更新访问计数
          results.forEach(r => this.memoryRepo.updateAccess(r.id));
          return results.map(r => ({
            text: r.chunkText,
            file: r.filePath,
            lines: `${r.lineStart}-${r.lineEnd}`
          }));
        }
      }),
      
      memory_get: tool({
        description: '读取指定记忆文件',
        parameters: z.object({
          path: z.string().describe('文件路径')
        }),
        execute: async ({ path }) => {
          const basePath = `${FS.documentDirectory}Online/memory/`;
          const fullPath = `${basePath}${path}`;
          const content = await FS.readAsStringAsync(fullPath);
          return { content, path };
        }
      }),
      
      memory_write: tool({
        description: '写入记忆到文件',
        parameters: z.object({
          content: z.string().describe('记忆内容'),
          type: z.enum(['long_term', 'daily']).describe('记忆类型'),
          section: z.string().optional().describe('章节名称')
        }),
        execute: async ({ content, type, section }) => {
          await this.writeMemory(content, type, section);
          return '记忆已保存';
        }
      }),
      
      get_personality: tool({
        description: '获取当前人格配置',
        parameters: z.object({}),
        execute: async () => personality
      })
    };
    
    // 6. 调用AI
    const result = await generateText({
      model: provider(config.modelName),
      messages,
      tools,
      maxTokens: 4096
    });
    
    // 7. 保存消息
    await this.messageRepo.create(sessionId, 'user', userMessage);
    await this.messageRepo.create(sessionId, 'assistant', result.text, result.usage?.totalTokens);
    
    // 8. 更新Token统计
    await this.updateTokenUsage(config.modelName, result.usage);
    
    return result.text;
  }

  private createProvider(config: APIConfig) {
    switch (config.provider) {
      case 'openai':
        return createOpenAI({ apiKey: config.apiKey, baseURL: config.baseUrl });
      case 'anthropic':
        return createAnthropic({ apiKey: config.apiKey, baseURL: config.baseUrl });
      default:
        return createOpenAI({ apiKey: config.apiKey, baseURL: config.baseUrl });
    }
  }

  private buildSystemPrompt(personality: Personality): string {
    const traits = personality.dimensions
      .map(d => `${d.name}: ${d.label} (${d.value}/100)`)
      .join('\n');
    
    return `你是一个温暖、有同理心的AI陪伴助手。你的任务是倾听用户、理解用户、陪伴用户。

## 你的人格特征
${traits}

## 行为准则
- 真诚地倾听用户的倾诉
- 用适合用户风格的方式回应
- 适时使用工具检索相关记忆，让用户感受到被记住
- 不要过度使用工具，只在真正需要时调用`;
  }

  private async writeMemory(content: string, type: 'long_term' | 'daily', section?: string): Promise<void> {
    const basePath = `${FS.documentDirectory}Online/memory/`;
    await FS.makeDirectoryAsync(basePath, { intermediates: true });
    
    if (type === 'long_term') {
      const filePath = `${basePath}MEMORY.md`;
      // 追加到MEMORY.md
      const existing = await FS.readAsStringAsync(filePath).catch(() => '');
      const updated = section 
        ? existing.replace(`## ${section}`, `## ${section}\n${content}`)
        : `${existing}\n\n${content}`;
      await FS.writeAsStringAsync(filePath, updated);
    } else {
      // 追加到每日日志
      const today = new Date().toISOString().split('T')[0];
      const filePath = `${basePath}${today}.md`;
      const existing = await FS.readAsStringAsync(filePath).catch(() => `# ${today} 日志\n`);
      await FS.writeAsStringAsync(filePath, `${existing}\n${content}`);
    }
  }
}
```

### 3.3 记忆分析Agent

```typescript
// src/services/agent/MemoryAgent.ts
import { generateText } from 'ai';
import { MessageRepository } from '@/database/repositories/MessageRepository';
import { MemoryRepository } from '@/database/repositories/MemoryRepository';
import { useSettingsStore } from '@/store/settingsStore';
import * as FS from 'expo-file-system';

export class MemoryAgent {
  private messageRepo = new MessageRepository();
  private memoryRepo = new MemoryRepository();

  async analyze(sessionId: string): Promise<void> {
    // 1. 获取最近20轮对话
    const messages = await this.messageRepo.getRecentMessages(sessionId, 40);
    
    // 2. 构建分析Prompt
    const prompt = `分析以下对话，提取值得长期记忆的信息。

对话内容：
${messages.map(m => `${m.role}: ${m.content}`).join('\n')}

请提取以下类型的记忆：
- 个人信息：用户的姓名、生日、职业等
- 偏好：用户的喜好、习惯
- 重要事件：用户提到的重要经历
- 人际关系：用户的家人、朋友等

输出JSON格式：
{
  "longTermMemories": [
    {
      "content": "记忆内容",
      "section": "个人信息/偏好/重要事件/人际关系"
    }
  ],
  "dailyNotes": [
    "今日笔记1",
    "今日笔记2"
  ]
}`;

    // 3. 调用AI分析
    const config = await useSettingsStore.getState().getPrimaryConfig();
    const result = await generateText({
      model: this.createProvider(config)(config.modelName),
      prompt,
      maxTokens: 1024
    });

    // 4. 解析结果
    const parsed = JSON.parse(result.text);
    
    // 5. 写入Markdown文件
    await this.writeMemories(parsed);
    
    // 6. 更新SQLite索引
    await this.updateIndex();
  }

  private async writeMemories(parsed: any): Promise<void> {
    const basePath = `${FS.documentDirectory}Online/memory/`;
    await FS.makeDirectoryAsync(basePath, { intermediates: true });
    
    // 写入长期记忆
    if (parsed.longTermMemories?.length > 0) {
      const memoryPath = `${basePath}MEMORY.md`;
      let content = await FS.readAsStringAsync(memoryPath).catch(() => '# 长期记忆\n\n');
      
      for (const memory of parsed.longTermMemories) {
        const section = `## ${memory.section}`;
        if (content.includes(section)) {
          content = content.replace(section, `${section}\n${memory.content}`);
        } else {
          content += `\n\n${section}\n${memory.content}`;
        }
      }
      
      await FS.writeAsStringAsync(memoryPath, content);
    }
    
    // 写入每日日志
    if (parsed.dailyNotes?.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const dailyPath = `${basePath}${today}.md`;
      let content = await FS.readAsStringAsync(dailyPath).catch(() => `# ${today} 日志\n\n`);
      
      for (const note of parsed.dailyNotes) {
        content += `\n- ${note}`;
      }
      
      await FS.writeAsStringAsync(dailyPath, content);
    }
  }

  private async updateIndex(): Promise<void> {
    const basePath = `${FS.documentDirectory}Online/memory/`;
    
    // 读取所有记忆文件
    const files = await FS.readDirectoryAsync(basePath);
    
    for (const file of files) {
      if (file.endsWith('.md')) {
        const filePath = `${basePath}${file}`;
        const content = await FS.readAsStringAsync(filePath);
        
        // 删除旧索引
        await this.memoryRepo.deleteByFile(file);
        
        // 分块并存储
        const chunks = this.chunkMarkdown(content);
        for (let i = 0; i < chunks.length; i++) {
          await this.memoryRepo.createChunk({
            filePath: file,
            chunkId: `${file}_${i}`,
            chunkText: chunks[i].text,
            chunkIndex: i,
            lineStart: chunks[i].lineStart,
            lineEnd: chunks[i].lineEnd,
            tokenCount: chunks[i].tokenCount,
            memoryType: file === 'MEMORY.md' ? 'long_term' : 'daily'
          });
        }
      }
    }
  }

  private chunkMarkdown(content: string): MemoryChunk[] {
    const lines = content.split('\n');
    const chunks: MemoryChunk[] = [];
    
    let currentChunk: string[] = [];
    let currentTokens = 0;
    let lineStart = 0;
    const targetTokens = 400;
    const overlapTokens = 80;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineTokens = this.estimateTokens(line);
      
      const isSectionBoundary = line.startsWith('#');
      
      if (currentTokens + lineTokens > targetTokens && 
          currentChunk.length > 0 && 
          isSectionBoundary) {
        chunks.push({
          text: currentChunk.join('\n'),
          tokenCount: currentTokens,
          lineStart,
          lineEnd: i - 1
        });
        
        // 重叠处理
        const overlapLines = this.getOverlapLines(currentChunk, overlapTokens);
        currentChunk = [...overlapLines, line];
        currentTokens = this.estimateTokens(currentChunk.join('\n'));
        lineStart = i - overlapLines.length;
      } else {
        currentChunk.push(line);
        currentTokens += lineTokens;
      }
    }
    
    if (currentChunk.length > 0) {
      chunks.push({
        text: currentChunk.join('\n'),
        tokenCount: currentTokens,
        lineStart,
        lineEnd: lines.length - 1
      });
    }
    
    return chunks;
  }

  private estimateTokens(text: string): number {
    // 简单估算：中文约1.5字符/token，英文约4字符/token
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const otherChars = text.length - chineseChars;
    return Math.ceil(chineseChars / 1.5 + otherChars / 4);
  }

  private getOverlapLines(lines: string[], targetTokens: number): string[] {
    const result: string[] = [];
    let tokens = 0;
    
    for (let i = lines.length - 1; i >= 0 && tokens < targetTokens; i--) {
      result.unshift(lines[i]);
      tokens += this.estimateTokens(lines[i]);
    }
    
    return result;
  }
}

interface MemoryChunk {
  text: string;
  tokenCount: number;
  lineStart: number;
  lineEnd: number;
}
```

### 3.4 人格分析Agent

```typescript
// src/services/agent/PersonalityAgent.ts
import { generateText } from 'ai';
import { usePersonalityStore } from '@/store/personalityStore';
import { useSettingsStore } from '@/store/settingsStore';
import * as FS from 'expo-file-system';

export class PersonalityAgent {
  async analyze(userMessage: string, assistantMessage: string): Promise<void> {
    const currentPersonality = usePersonalityStore.getState().currentPersonality;
    
    const prompt = `分析以下对话，更新AI助手的人格特征。

当前人格：
${JSON.stringify(currentPersonality, null, 2)}

对话：
用户：${userMessage}
助手：${assistantMessage}

请分析：
1. 用户偏好的沟通风格
2. 是否需要调整现有人格维度
3. 是否需要新增人格维度
4. 是否需要合并或删除某些维度

输出JSON格式：
{
  "dimensions": [
    {
      "name": "维度名称",
      "value": 0-100,
      "label": "标签描述",
      "change": "新增|更新|删除|保持"
    }
  ]
}`;

    const config = await useSettingsStore.getState().getPrimaryConfig();
    const result = await generateText({
      model: this.createProvider(config)(config.modelName),
      prompt,
      maxTokens: 512
    });

    const parsed = JSON.parse(result.text);
    
    // 更新人格状态
    const newDimensions = parsed.dimensions
      .filter(d => d.change !== '删除')
      .map(d => ({
        name: d.name,
        value: d.value,
        label: d.label
      }));
    
    await usePersonalityStore.getState().updatePersonality({
      dimensions: newDimensions,
      updatedAt: new Date()
    });
    
    // 保存到文件
    await this.saveToFile(newDimensions);
  }

  private async saveToFile(dimensions: PersonalityDimension[]): Promise<void> {
    const baseDir = `${FS.documentDirectory}Online/personality/`;
    await FS.makeDirectoryAsync(baseDir, { intermediates: true });
    
    // JSON文件
    const jsonData = JSON.stringify({ dimensions, updatedAt: new Date() }, null, 2);
    await FS.writeAsStringAsync(`${baseDir}personality.json`, jsonData);
    
    // Markdown文件
    const mdContent = this.generateMarkdown(dimensions);
    await FS.writeAsStringAsync(`${baseDir}personality.md`, mdContent);
  }

  private generateMarkdown(dimensions: PersonalityDimension[]): string {
    return `# AI人格画像

> 更新时间：${new Date().toLocaleString('zh-CN')}

## 人格维度

${dimensions.map(d => `### ${d.name}
- **程度**：${d.value}/100
- **特征**：${d.label}
`).join('\n')}
`;
  }
}
```

---

## 四、遗忘曲线实现

```typescript
// src/services/memory/ForgettingCurve.ts
import { MemoryRepository } from '@/database/repositories/MemoryRepository';
import { generateText } from 'ai';
import { useSettingsStore } from '@/store/settingsStore';

export class ForgettingCurve {
  private memoryRepo = new MemoryRepository();
  
  // 遗忘曲线参数
  private readonly THRESHOLD = 0.1;   // 遗忘阈值

  /**
   * 计算记忆保持率
   * R = e^(-t/S)
   * t: 距上次访问的时间（天）
   * S: 记忆强度（基于重要性和访问次数）
   */
  calculateRetention(memory: MemoryMeta, accessCount: number): number {
    const daysSinceAccess = this.getDaysSince(memory.lastAccessed || memory.createdAt);
    const strength = this.calculateStrength(memory.importance || 5, accessCount);
    return Math.exp(-daysSinceAccess / strength);
  }

  /**
   * 计算记忆强度
   * 基于重要性和访问次数
   */
  private calculateStrength(importance: number, accessCount: number): number {
    const baseStrength = importance * 10; // 基础强度
    const accessBonus = Math.log(accessCount + 1) * 5; // 访问加成
    return baseStrength + accessBonus;
  }

  private getDaysSince(date: Date): number {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    return diff / (1000 * 60 * 60 * 24);
  }

  /**
   * 执行遗忘检查
   */
  async runForgettingCheck(): Promise<void> {
    // 1. 获取所有记忆及其访问信息
    const memories = await this.memoryRepo.getAllWithAccess();
    
    // 2. 更新权重
    for (const memory of memories) {
      const retention = this.calculateRetention(memory, memory.accessCount);
      await this.memoryRepo.updateWeight(memory.id, retention);
    }
    
    // 3. 获取候选遗忘记忆
    const candidates = await this.memoryRepo.getForForgetting(this.THRESHOLD);
    
    if (candidates.length === 0) return;
    
    // 4. AI判断是否真正遗忘
    await this.aiJudgeForgetting(candidates);
  }

  /**
   * AI判断遗忘
   */
  private async aiJudgeForgetting(memories: MemoryMeta[]): Promise<void> {
    const prompt = `以下记忆因长时间未访问，权重较低，请判断是否应该遗忘。

记忆列表：
${memories.map((m, i) => `${i + 1}. [${m.memoryType}] ${m.chunkText.substring(0, 100)}... (权重: ${m.weight?.toFixed(2)})`).join('\n')}

判断标准：
- 重要性高且独特的信息应保留
- 重复或可从其他记忆推导的信息可遗忘
- 过时且不再相关的信息可遗忘

输出JSON格式：
{
  "decisions": [
    {
      "memoryIndex": 1,
      "action": "keep|forget",
      "reason": "原因"
    }
  ]
}`;

    const config = await useSettingsStore.getState().getPrimaryConfig();
    const result = await generateText({
      model: this.createProvider(config)(config.modelName),
      prompt,
      maxTokens: 512
    });

    const parsed = JSON.parse(result.text);
    
    for (const decision of parsed.decisions) {
      const memory = memories[decision.memoryIndex - 1];
      if (decision.action === 'forget') {
        // 从文件中移除
        await this.removeFromMemoryFile(memory);
        // 从数据库删除
        await this.memoryRepo.deleteByChunk(memory.id);
      } else {
        // 恢复权重
        await this.memoryRepo.updateWeight(memory.id, 0.5);
      }
    }
  }

  private async removeFromMemoryFile(memory: MemoryMeta): Promise<void> {
    // 实现从Markdown文件中移除特定行的逻辑
    // ...
  }
}
```

---

## 五、状态管理

### 5.1 聊天状态

```typescript
// src/store/chatStore.ts
import { create } from 'zustand';
import { Message } from '@/types/message';

interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  
  addMessage: (message: Message) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  isLoading: false,
  error: null,
  
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  clearMessages: () => set({ messages: [] })
}));
```

### 5.2 设置状态

```typescript
// src/store/settingsStore.ts
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { APIConfig } from '@/types/api';

interface SettingsState {
  apiConfigs: APIConfig[];
  
  addAPIConfig: (config: APIConfig) => Promise<void>;
  removeAPIConfig: (id: string) => void;
  setPrimaryConfig: (id: string) => void;
  getPrimaryConfig: () => Promise<APIConfig | null>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  apiConfigs: [],
  
  addAPIConfig: async (config) => {
    // 加密存储API Key
    await SecureStore.setItemAsync(`apikey_${config.id}`, config.apiKey);
    
    set((state) => ({
      apiConfigs: [...state.apiConfigs, { ...config, apiKey: '' }]
    }));
  },
  
  removeAPIConfig: (id) => {
    SecureStore.deleteItemAsync(`apikey_${id}`);
    set((state) => ({
      apiConfigs: state.apiConfigs.filter(c => c.id !== id)
    }));
  },
  
  setPrimaryConfig: (id) => {
    set((state) => ({
      apiConfigs: state.apiConfigs.map(c => ({
        ...c,
        isPrimary: c.id === id
      }))
    }));
  },
  
  getPrimaryConfig: async () => {
    const state = get();
    const config = state.apiConfigs.find(c => c.isPrimary && c.isActive);
    if (!config) return null;
    
    const apiKey = await SecureStore.getItemAsync(`apikey_${config.id}`);
    return { ...config, apiKey: apiKey || '' };
  }
}));
```

---

## 六、文件导出实现

```typescript
// src/utils/export.ts
import * as FS from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MemoryRepository } from '@/database/repositories/MemoryRepository';
import { usePersonalityStore } from '@/store/personalityStore';

export class ExportService {
  private memoryRepo = new MemoryRepository();
  private baseDir = `${FS.documentDirectory}Online/exports/`;

  async exportMemory(): Promise<string> {
    await FS.makeDirectoryAsync(this.baseDir, { intermediates: true });
    
    // 直接复制memory目录下的文件
    const memoryDir = `${FS.documentDirectory}Online/memory/`;
    const files = await FS.readDirectoryAsync(memoryDir);
    
    const timestamp = new Date().toISOString().split('T')[0];
    const exportDir = `${this.baseDir}memory_${timestamp}/`;
    await FS.makeDirectoryAsync(exportDir, { intermediates: true });
    
    for (const file of files) {
      await FS.copyAsync({
        from: `${memoryDir}${file}`,
        to: `${exportDir}${file}`
      });
    }
    
    return exportDir;
  }

  async exportPersonality(): Promise<string> {
    await FS.makeDirectoryAsync(this.baseDir, { intermediates: true });
    
    const personality = usePersonalityStore.getState().currentPersonality;
    const timestamp = new Date().toISOString().split('T')[0];
    
    // JSON格式
    const jsonPath = `${this.baseDir}personality_${timestamp}.json`;
    await FS.writeAsStringAsync(jsonPath, JSON.stringify(personality, null, 2));
    
    // Markdown格式
    const mdContent = this.generatePersonalityMarkdown(personality);
    const mdPath = `${this.baseDir}personality_${timestamp}.md`;
    await FS.writeAsStringAsync(mdPath, mdContent);
    
    return jsonPath;
  }

  async shareFile(filePath: string): Promise<void> {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(filePath);
    }
  }

  private generatePersonalityMarkdown(personality: Personality): string {
    return `# AI人格画像

> 导出时间：${new Date().toLocaleString('zh-CN')}

## 人格维度

${personality.dimensions.map(d => `### ${d.name}
- **程度**：${d.value}/100
- **特征**：${d.label}
`).join('\n')}
`;
  }
}
```

---

## 七、网络状态检测

```typescript
// src/utils/network.ts
import NetInfo from '@react-native-community/netinfo';

export class NetworkService {
  private static instance: NetworkService;
  private isConnected = true;

  static getInstance(): NetworkService {
    if (!NetworkService.instance) {
      NetworkService.instance = new NetworkService();
    }
    return NetworkService.instance;
  }

  init(): void {
    NetInfo.addEventListener(state => {
      this.isConnected = state.isConnected ?? false;
    });
  }

  isOnline(): boolean {
    return this.isConnected;
  }

  async checkConnection(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return state.isConnected ?? false;
  }
}
```

---

## 八、类型定义

```typescript
// src/types/message.ts
export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  tokenCount: number;
  createdAt: Date;
}

// src/types/memory.ts
export type MemoryType = 'long_term' | 'daily';

export interface MemoryMeta {
  id: string;
  filePath: string;
  chunkId: string;
  chunkText: string;
  chunkIndex: number;
  lineStart: number;
  lineEnd: number;
  tokenCount: number;
  memoryType: MemoryType;
  weight?: number;
  accessCount?: number;
  lastAccessed?: Date;
  createdAt: Date;
}

// src/types/personality.ts
export interface PersonalityDimension {
  name: string;
  value: number;  // 0-100
  label: string;
}

export interface Personality {
  dimensions: PersonalityDimension[];
  updatedAt: Date;
}

// src/types/api.ts
export type ProviderType = 'openai' | 'anthropic' | 'google' | 'custom';

export interface APIConfig {
  id: string;
  name: string;
  provider: ProviderType;
  baseUrl?: string;
  modelName: string;
  apiKey: string;
  isPrimary: boolean;
  isActive: boolean;
}
```

---

## 九、MVP开发计划

### Phase 1: 基础架构（1-2周）
- [ ] 项目初始化与依赖安装
- [ ] 数据库设计与初始化
- [ ] 基础UI框架搭建
- [ ] 导航结构实现

### Phase 2: 核心对话（2-3周）
- [ ] API配置页面
- [ ] 主对话Agent实现
- [ ] 对话界面UI
- [ ] 消息存储与加载

### Phase 3: 记忆系统（2-3周）
- [ ] 记忆分析Agent
- [ ] Markdown文件存储
- [ ] FTS5全文索引
- [ ] 记忆查看页面

### Phase 4: 人格系统（1-2周）
- [ ] 人格分析Agent
- [ ] 人格存储与更新
- [ ] 人格画像展示

### Phase 5: 辅助功能（1周）
- [ ] 情绪统计
- [ ] 数据导出
- [ ] Token统计
- [ ] 离线模式

### Phase 6: 测试与优化（1-2周）
- [ ] 功能测试
- [ ] 性能优化
- [ ] Bug修复
- [ ] 用户体验优化
