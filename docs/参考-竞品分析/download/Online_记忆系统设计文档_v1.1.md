# Online - 记忆系统设计文档

> 版本：V1.1 | 日期：2026年2月
> 参考：OpenClaw Memory System

---

## 一、设计理念

Online 的记忆系统参考 OpenClaw 的设计，采用 **Markdown 文件 + SQLite 索引** 的双存储架构：

- **Markdown 文件**：记忆的源数据，人类可读、可编辑、可导出
- **SQLite 索引**：元数据和全文索引，支持关键词检索

这种设计确保：
1. 用户始终拥有数据的完全控制权
2. 记忆数据透明可见，可直接查看和编辑
3. 高效的关键词检索能力
4. 数据导出和迁移简单

---

## 二、存储架构

### 2.1 文件结构

```
/Documents/Online/
├── data/
│   └── online.db                    # SQLite数据库（元数据+全文索引）
├── memory/
│   ├── MEMORY.md                    # 长期记忆（精选、持久）
│   ├── 2026-02-01.md                # 每日日志
│   ├── 2026-02-02.md
│   ├── 2026-02-03.md
│   └── ...
├── personality/
│   ├── personality.json             # 人格配置（程序读取）
│   └── personality.md               # 人格画像（用户查看）
├── summaries/
│   ├── 2026-02-01-summary.md        # 对话摘要
│   └── ...
└── config/
    └── settings.json                # 应用设置
```

### 2.2 记忆文件格式

#### MEMORY.md（长期记忆）

```markdown
# 长期记忆

> 最后更新：2026-02-18

## 个人信息

- 姓名：用户
- 生日：3月15日
- 职业：软件工程师

## 偏好

- 喜欢幽默风趣的交流方式
- 偏好简洁直接的回答
- 对技术话题特别感兴趣

## 重要事件

- 2026-02-01：开始使用 Online
- 2026-02-10：提到最近在做一个 AI 项目

## 人际关系

- 有一个妹妹，关系很好
- 和妈妈偶尔会有矛盾
```

#### memory/YYYY-MM-DD.md（每日日志）

```markdown
# 2026-02-18 日志

## 上午

- 用户提到今天心情不错
- 讨论了最近的工作项目
- 用户说周末打算去爬山

## 下午

- 用户分享了一张风景照片
- 聊到了对未来的规划
- 用户表示希望能更自律

---
*自动生成于 2026-02-18 23:59*
```

---

## 三、SQLite 索引结构

### 3.1 数据库表设计

```sql
-- 记忆元数据表
CREATE TABLE memory_meta (
    id TEXT PRIMARY KEY,
    file_path TEXT NOT NULL,           -- 文件路径（相对路径）
    chunk_id TEXT NOT NULL,            -- 片段ID
    chunk_text TEXT NOT NULL,          -- 片段文本
    chunk_index INTEGER,               -- 片段在文件中的位置
    line_start INTEGER,                -- 起始行号
    line_end INTEGER,                  -- 结束行号
    token_count INTEGER,               -- Token数量
    memory_type TEXT,                  -- 记忆类型：long_term / daily
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(file_path, chunk_id)
);

-- 全文搜索表（FTS5）
CREATE VIRTUAL TABLE memory_fts USING fts5(
    chunk_text,
    file_path,
    content='memory_meta',
    content_rowid='rowid'
);

-- 访问统计表（用于遗忘曲线）
CREATE TABLE memory_access (
    id TEXT PRIMARY KEY,
    meta_id TEXT NOT NULL,
    access_count INTEGER DEFAULT 0,
    last_accessed DATETIME,
    weight REAL DEFAULT 1.0,           -- 记忆权重
    FOREIGN KEY (meta_id) REFERENCES memory_meta(id) ON DELETE CASCADE
);
```

### 3.2 索引设计

```sql
CREATE INDEX idx_memory_meta_file ON memory_meta(file_path);
CREATE INDEX idx_memory_meta_type ON memory_meta(memory_type);
CREATE INDEX idx_memory_access_weight ON memory_access(weight);
```

---

## 四、记忆生命周期

### 4.1 记忆写入流程

```
对话发生
    │
    ↓
每20轮对话触发
    │
    ├──→ 提取长期记忆 → 写入 MEMORY.md
    │
    └──→ 提取日常信息 → 追加到 memory/YYYY-MM-DD.md
    │
    ↓
文件变化监听触发
    │
    ↓
更新 SQLite 索引
    │
    ├──→ 分块（Chunking）：~400 tokens，80 tokens 重叠
    │
    └──→ 存储到 memory_meta + memory_fts 表
```

### 4.2 记忆检索流程

```
用户查询
    │
    ↓
关键词提取
    │
    ↓
BM25 全文搜索
    │
    SELECT * FROM memory_fts
    WHERE memory_fts MATCH 'keywords'
    ORDER BY rank
    LIMIT N
    │
    ↓
时间衰减处理
    │
    ├──→ 长期记忆（MEMORY.md）：不衰减
    └──→ 每日日志：按半衰期衰减（默认30天）
    │
    ↓
返回 Top-K 结果
```

---

## 五、遗忘机制

### 5.1 时间衰减算法

```typescript
// 衰减公式
decayedScore = score × e^(-λ × ageInDays)

// λ = ln(2) / halfLifeDays
// 默认半衰期 30 天

/**
 * 计算衰减后的分数
 * @param score 原始分数
 * @param ageInDays 记忆年龄（天）
 * @param halfLifeDays 半衰期（天）
 */
function applyTemporalDecay(
  score: number,
  ageInDays: number,
  halfLifeDays: number = 30
): number {
  const lambda = Math.log(2) / halfLifeDays;
  return score * Math.exp(-lambda * ageInDays);
}
```

### 5.2 衰减效果示例

| 记忆年龄 | 衰减后权重（半衰期30天） |
|---------|------------------------|
| 今天 | 100% |
| 7天 | 85% |
| 30天 | 50% |
| 60天 | 25% |
| 90天 | 12.5% |
| 180天 | 1.6% |

### 5.3 遗忘判断流程

```
定时触发（如每周）
    │
    ↓
计算所有记忆的衰减权重
    │
    ↓
筛选权重 < 阈值（如 0.1）的记忆
    │
    ↓
Forgetting Agent 判断
    │
    ├──→ 保留：恢复权重到 0.5
    │
    └──→ 遗忘：
          ├──→ 从 MEMORY.md 移除
          └──→ 从 SQLite 删除
```

---

## 六、记忆工具定义

### 6.1 memory_search 工具

```typescript
const memorySearchTool = {
  name: 'memory_search',
  description: '关键词搜索记忆，返回相关片段',
  parameters: {
    query: { 
      type: 'string', 
      description: '搜索关键词' 
    },
    limit: { 
      type: 'number', 
      description: '返回结果数量',
      default: 5 
    },
    type: {
      type: 'string',
      enum: ['all', 'long_term', 'daily'],
      description: '记忆类型筛选',
      default: 'all'
    }
  },
  returns: {
    results: [{
      snippet: 'string',      // 片段文本
      filePath: 'string',     // 文件路径
      lineStart: 'number',    // 起始行
      lineEnd: 'number',      // 结束行
      score: 'number',        // 相关性分数
      memoryType: 'string'    // 记忆类型
    }]
  }
};
```

### 6.2 memory_get 工具

```typescript
const memoryGetTool = {
  name: 'memory_get',
  description: '读取指定记忆文件的完整内容',
  parameters: {
    path: { 
      type: 'string', 
      description: '文件路径（相对路径）' 
    },
    lineStart: { 
      type: 'number', 
      description: '起始行（可选）' 
    },
    lineCount: { 
      type: 'number', 
      description: '读取行数（可选）' 
    }
  },
  returns: {
    content: 'string',       // 文件内容
    path: 'string',          // 文件路径
    exists: 'boolean'        // 文件是否存在
  }
};
```

### 6.3 memory_write 工具

```typescript
const memoryWriteTool = {
  name: 'memory_write',
  description: '写入记忆到指定文件',
  parameters: {
    content: { 
      type: 'string', 
      description: '记忆内容' 
    },
    type: {
      type: 'string',
      enum: ['long_term', 'daily'],
      description: '记忆类型'
    },
    section: { 
      type: 'string', 
      description: '写入的章节（仅长期记忆）' 
    },
    append: { 
      type: 'boolean', 
      description: '是否追加模式',
      default: true 
    }
  }
};
```

---

## 七、分块策略

### 7.1 分块参数

| 参数 | 值 | 说明 |
|------|-----|------|
| 目标块大小 | ~400 tokens | 每个记忆块的目标大小 |
| 重叠大小 | ~80 tokens | 相邻块之间的重叠 |
| 最小块大小 | ~100 tokens | 小于此值不分割 |
| 最大块大小 | ~600 tokens | 超出则强制分割 |

### 7.2 分块实现

```typescript
interface MemoryChunk {
  id: string;
  text: string;
  tokenCount: number;
  lineStart: number;
  lineEnd: number;
}

function chunkMarkdown(
  content: string,
  targetTokens: number = 400,
  overlapTokens: number = 80
): MemoryChunk[] {
  const lines = content.split('\n');
  const chunks: MemoryChunk[] = [];
  
  let currentChunk: string[] = [];
  let currentTokens = 0;
  let lineStart = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineTokens = estimateTokens(line);
    
    // 检查是否是章节边界
    const isSectionBoundary = line.startsWith('#') || line.startsWith('##');
    
    if (currentTokens + lineTokens > targetTokens && 
        currentChunk.length > 0 && 
        isSectionBoundary) {
      // 保存当前块
      chunks.push(createChunk(currentChunk, lineStart, i - 1));
      
      // 开始新块（包含重叠）
      const overlapLines = getOverlapLines(currentChunk, overlapTokens);
      currentChunk = [...overlapLines, line];
      currentTokens = estimateTokens(currentChunk.join('\n'));
      lineStart = i - overlapLines.length;
    } else {
      currentChunk.push(line);
      currentTokens += lineTokens;
    }
  }
  
  // 保存最后一块
  if (currentChunk.length > 0) {
    chunks.push(createChunk(currentChunk, lineStart, lines.length - 1));
  }
  
  return chunks;
}
```

---

## 八、关键词搜索实现

### 8.1 BM25 全文搜索

```typescript
async function keywordSearch(
  query: string,
  limit: number,
  memoryType?: 'long_term' | 'daily'
): Promise<SearchResult[]> {
  const db = getDatabase();
  
  // 提取关键词
  const keywords = extractKeywords(query);
  const ftsQuery = keywords.join(' OR ');
  
  // 使用 FTS5 进行全文搜索
  let sql = `
    SELECT 
      m.id,
      m.chunk_text,
      m.file_path,
      m.line_start,
      m.line_end,
      m.memory_type,
      bm25(memory_fts) as rank
    FROM memory_fts
    JOIN memory_meta m ON memory_fts.file_path = m.file_path
    WHERE memory_fts MATCH ?
  `;
  
  const params: any[] = [ftsQuery];
  
  // 类型筛选
  if (memoryType) {
    sql += ` AND m.memory_type = ?`;
    params.push(memoryType);
  }
  
  sql += ` ORDER BY rank LIMIT ?`;
  params.push(limit);
  
  const results = await db.getAllAsync<SearchResult>(sql, params);
  
  // 将 BM25 分数转换为 0-1 范围
  return results.map(r => ({
    ...r,
    score: 1 / (1 + Math.max(0, r.rank))
  }));
}
```

### 8.2 关键词提取

```typescript
function extractKeywords(query: string): string[] {
  // 简单分词
  const words = query
    .toLowerCase()
    .replace(/[^\w\s\u4e00-\u9fa5]/g, ' ')  // 保留中文和英文
    .split(/\s+/)
    .filter(w => w.length > 1);  // 过滤单字
  
  // 移除停用词
  const stopWords = new Set(['的', '了', '是', '在', '我', '你', '他', '她', '它', 'the', 'a', 'an', 'is', 'are', 'was', 'were']);
  
  return words.filter(w => !stopWords.has(w));
}
```

---

## 九、文件监听与索引更新

### 9.1 监听机制

```typescript
import * as FS from 'expo-file-system';

class MemoryFileWatcher {
  private debounceTimer: NodeJS.Timeout | null = null;
  private readonly DEBOUNCE_MS = 1500;

  async onFileChange(filePath: string) {
    // 防抖处理
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    
    this.debounceTimer = setTimeout(() => {
      this.updateIndex(filePath);
    }, this.DEBOUNCE_MS);
  }

  private async updateIndex(filePath: string) {
    // 1. 读取文件内容
    const content = await FS.readAsStringAsync(filePath);
    
    // 2. 分块
    const chunks = chunkMarkdown(content);
    
    // 3. 删除旧索引
    await this.deleteOldIndex(filePath);
    
    // 4. 存储新索引
    for (const chunk of chunks) {
      await this.storeChunk(filePath, chunk);
    }
  }

  private async deleteOldIndex(filePath: string) {
    const db = getDatabase();
    await db.runAsync(
      `DELETE FROM memory_meta WHERE file_path = ?`,
      [filePath]
    );
  }

  private async storeChunk(filePath: string, chunk: MemoryChunk) {
    const db = getDatabase();
    const id = uuid();
    
    await db.runAsync(
      `INSERT INTO memory_meta (id, file_path, chunk_id, chunk_text, chunk_index, line_start, line_end, token_count, memory_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, filePath, chunk.id, chunk.text, chunk.chunkIndex, chunk.lineStart, chunk.lineEnd, chunk.tokenCount, this.getMemoryType(filePath)]
    );
  }

  private getMemoryType(filePath: string): 'long_term' | 'daily' {
    return filePath.includes('MEMORY.md') ? 'long_term' : 'daily';
  }
}
```

---

## 十、实现优先级

### MVP 阶段

1. ✅ 基础文件结构（MEMORY.md + daily logs）
2. ✅ SQLite 元数据存储
3. ✅ FTS5 全文索引
4. ✅ 关键词搜索
5. ✅ memory_search 工具
6. ✅ memory_get 工具
7. ✅ memory_write 工具

### 后续迭代

1. ⏳ 时间衰减
2. ⏳ 文件变化监听优化
3. ⏳ 记忆合并与去重
4. ⏳ 记忆重要性评分优化

---

## 十一、与 OpenClaw 的差异

| 特性 | OpenClaw | Online |
|------|----------|--------|
| 运行环境 | Node.js 服务端 | React Native 移动端 |
| 向量搜索 | 支持（sqlite-vec） | 暂不支持 |
| 全文搜索 | 支持（FTS5） | 支持（FTS5） |
| 混合搜索 | 支持 | 暂不支持（仅关键词） |
| 时间衰减 | 支持 | 支持 |
| 文件监听 | 原生文件系统 | Expo FileSystem（有限） |
| 记忆类型 | MEMORY.md + daily | MEMORY.md + daily（相同） |
