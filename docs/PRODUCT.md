# Online - 陪伴型AI应用产品文档

> 从零到一的视角 · 角色：产品经理

## 1. 产品愿景

### 1.1 我想要做什么

我叫刘铭熙，我想做一款**有温度的AI陪伴应用**。

市面上已经有很多AI聊天机器人了——Replika、Character.AI、小冰......但它们都有一个共同的问题：**它们是工具，不是伙伴**。

我想做的，是一款能够真正理解用户、和用户建立长期关系的AI伴侣应用。它不只是回答问题，而是在意你的情绪，记住你们之间的点点滴滴，陪伴你度过每一天。

### 1.2 核心定位

**不是工具，是关系**

这句话是我们产品的核心定位。我们不做功能性的AI助手（如查天气、设闹钟），我们只专注于一件事：**陪伴**。

### 1.3 产品名称

**Online** —— 时刻在线，永远陪伴

---

## 2. 核心理念

### 2.1 BYOK (Bring Your Own Key)

不需要后端服务器，App 直连 OpenAI 兼容 API。用户自行配置 API 端点地址和 API Key，完全掌控自己的数据和费用。

### 2.2 一切皆文件

模仿 OpenClaw 架构，人格和记忆都存储在本地 Markdown 文件中：

- **人格文件**：SOUL.md, IDENTITY.md, USER.md, AGENTS.md
- **记忆文件**：MEMORY.md (核心记忆) + 每日日志 (YYYY-MM-DD.md)

### 2.3 混合记忆系统

- **短期记忆**：会话内上下文（滑动窗口 + 摘要）
- **长期记忆**：跨会话持久化到本地
- **触发方式**：
  - 自动判断（AI 认为重要）
  - 关键词触发（记住、我的名字是...）
  - 异步 Agent 分析（每次消息后总结结构化内容）

### 2.4 AI 自我完善

- AI 会自动更新人格文件
- 每天总结更新
- 触发更新（重要新信息）

---

## 3. 技术架构

### 3.1 技术栈

| 层级 | 技术选型 |
|------|----------|
| 框架 | React Native (Expo) |
| 导航 | Expo Router |
| UI 组件 | React Native Reusables |
| 样式 | NativeWind (Tailwind CSS) |
| AI | SiliconFlow API / OpenAI / DeepSeek |
| 配置存储 | expo-secure-store |
| 文件存储 | expo-file-system |
| 数据库 | expo-sqlite (向量索引) |
| 渲染 | markdown-to-jsx |
| 图标 | Lucide React Native |

### 3.2 API 配置

**预设服务商**：
- 硅基流动 (SiliconFlow)
- OpenAI
- DeepSeek 官方

**自定义配置**：
- 用户可输入任意 API 端点地址
- 用户可输入任意 API Key
- 安全存储，加密保护

---

## 4. 页面结构

### 4.1 Tab 导航

- **聊天 (Chat)**: 欢迎页面，点击进入聊天详情
- **记忆 (Memory)**: 记忆里程碑时间线
- **设置 (Settings)**: AI 配置和人格管理

### 4.2 Stack 导航

- **chats.tsx**: 聊天详情页面，消息列表 + 输入框
- **ai-settings.tsx**: API 配置（服务商选择、端点、Key）
- **ai-core.tsx**: AI 核心文件管理列表
- **ai-core/[id].tsx**: 核心文件详情/编辑
- **onboarding.tsx**: 首次引导页面

### 4.3 工作区目录结构

```
<App Document Directory>/
└── workspace/
    ├── SOUL.md          # 人格价值观（你是谁）
    ├── IDENTITY.md      # 身份信息（名字、风格、Emoji）
    ├── USER.md          # 用户画像（用户是谁、偏好）
    ├── AGENTS.md        # 行为协议（怎么做事、记忆规则）
    └── memory/
        ├── MEMORY.md      # 长期核心记忆（重要决策、事实）
        └── 2025-02-16.md  # 每日日志（自动生成）
```

---

## 5. 核心功能

### 5.1 聊天系统

**单会话模式**：
- 只有一个持续对话
- 退出后再次进入继续同一对话

**对话历史处理**：
- 滑动窗口：默认保留最近 20 条消息
- 摘要模式：历史消息压缩成摘要
- 同时发送：滑动窗口内容 + 摘要一起发送给 AI

**消息格式**：
- 文本消息
- Markdown 渲染支持

### 5.2 记忆系统

**短期记忆（会话内）**：
- 滑动窗口保留最近 N 条对话
- 摘要生成器将历史压缩

**长期记忆（跨会话）**：
- 持久化到本地 Markdown 文件
- 支持导出备份

**触发记忆的方式**：
1. **自动判断**：AI 认为重要就自动保存
2. **关键词触发**：包含特定词（如"记住"、"我的名字是"）才保存
3. **异步 Agent 分析**：每次消息后调用 AI 分析，输出结构化内容

**结构化内容格式**：
```typescript
interface MemoryItem {
  type: "fact" | "preference" | "event" | "relationship";
  content: string;
  importance: number; // 0-1
  createdAt: string;
  source: string; // 来源对话
}
```

### 5.3 人格系统

**首次引导（分步骤）**：
1. 基础信息：AI 名字、性别、性格
2. 背景故事：AI 的出身、经历、目标
3. 关系定义：AI 和用户的关系、相处模式

**人格文件**：
- SOUL.md：核心价值观
- IDENTITY.md：身份信息（名字、风格、Emoji）
- USER.md：用户画像
- AGENTS.md：行为规则

**AI 自我完善**：
- 每天总结更新人格文件
- 触发更新（当有重要新信息时）

**导出功能**：
- 支持导出人格文件
- 支持导出记忆文件

### 5.4 记忆里程碑

**展示方式**：时间线

**数据来源**：AI 总结长期记忆后生成

---

## 6. 支持的模型

| 类别 | 模型 |
|------|------|
| SiliconFlow | DeepSeek V3, DeepSeek R1, Qwen3 32B, GLM-4, GPT-4o |
| OpenAI | GPT-4o, GPT-4o Mini |
| DeepSeek | DeepSeek Chat |

---

## 7. 开发路线图

### 阶段一：基础框架 ✅ 已完成

- [x] Expo 项目初始化
- [x] NativeWind 配置
- [x] React Native Reusables
- [x] Expo Router 文件路由
- [x] 主题系统 (light/dark)
- [x] Tab 导航
- [x] Stack 导航
- [x] 基础 UI 组件
- [x] AI API 对接

### 阶段二：API 配置系统 ✅ 已完成

- [x] 预设服务商选择 UI
- [x] 自定义端点输入
- [x] API Key 安全存储
- [x] 配置持久化

### 阶段三：聊天功能完善 ✅ 已完成

- [x] FlashList 消息列表
- [x] 摘要生成器
- [x] 消息持久化存储
- [x] Markdown 渲染

### 阶段四：记忆系统 ✅ 已完成

- [x] 本地存储设计 (lib/workspace.ts)
- [x] 短期记忆（滑动窗口 + 摘要）(lib/window.ts, services/summarizer.ts)
- [x] 长期记忆存储 (lib/memory.ts)
- [x] 触发记忆逻辑
- [x] 异步 Agent 分析
- [x] 记忆导出功能

### 阶段五：人格系统 ✅ 已完成

- [x] 首次引导 UI (app/(stack)/onboarding.tsx)
- [x] 人格文件模板 (lib/personality.ts)
- [x] 人格文件生成 (SOUL.md, IDENTITY.md, USER.md, AGENTS.md)
- [x] AI 自我完善逻辑 (services/self-improvement.ts)
- [x] 人格导出功能（JSON + ZIP）

### 阶段六：记忆里程碑 ✅ 已完成

- [x] 里程碑时间线 UI (app/(tab)/milestones.tsx)
- [x] AI 总结长期记忆 (lib/milestone-storage.ts)
- [x] 里程碑展示 (app/(stack)/milestone-detail.tsx)

---

## 附录

### 相关文档

- [TODO](./TODO.md) - 开发待办事项
- [CLAUDE.md](../CLAUDE.md) - Claude Code 使用指南

---

**文档信息**
- 创建时间：2026年2月14日
- 更新时间：2026年2月17日
- 作者：刘铭熙
- 版本：v4.0
