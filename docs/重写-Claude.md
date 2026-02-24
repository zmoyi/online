# Claude.md - 陪伴型 AI 应用开发指南

本文档为 Claude Code 提供项目开发指导，包含项目概述、目录结构、核心模块说明、开发规范和常用命令。

---

## 1. 项目概述

### 1.1 项目名称与愿景

**项目名称**: Companion AI (陪伴型AI应用)

**产品愿景**: 创建一款有温度的 AI 伴侣，能够通过深度记忆管理和情感理解与用户建立长期关系。

**核心概念**:
- **BYOK (Bring Your Own Key)**: 应用直连 OpenAI 兼容 API，无需后端服务器
- **一切皆文件**: 参照 OpenClaw 架构，人格和记忆存储为本地 Markdown 文件
- **混合记忆系统**: 向量搜索 (细粒度召回) + 每日日志 (长期归档)

### 1.2 技术栈

| 类别 | 技术选型 |
|------|----------|
| 框架 | React Native (Expo) |
| AI SDK | Vercel AI SDK (`ai`, `@ai-sdk/openai`) |
| 存储 | `expo-file-system` (人格/日志), `expo-sqlite` (向量索引), `expo-secure-store` (API密钥) |
| UI | NativeWind (Tailwind CSS), React Native Reusables, markdown-to-jsx |
| 导航 | Expo Router (文件路由) |
| 列表 | @shopify/flash-list |

### 1.3 支持平台

- iOS
- Android
- Web

---

## 2. 目录结构说明

### 2.1 项目根目录结构

```
/home/liumx/project/online/
├── app/                    # 路由页面 (Expo Router 文件路由)
│   ├── (stack)/            # Stack 导航页面
│   ├── (tab)/              # Tab 导航页面
│   ├── _layout.tsx         # 根布局
│   └── +html.tsx           # HTML 模板
├── components/             # 组件目录
│   ├── ui/                 # 通用 UI 组件 (30+)
│   └── chat/               # 聊天相关组件
├── services/               # 业务逻辑服务
├── lib/                    # 工具库
├── docs/                   # 文档目录
├── assets/                 # 静态资源
└── node_modules/           # 依赖
```

### 2.2 app/ 目录 (路由页面)

```
app/
├── (stack)/                    # Stack 导航（页面栈）
│   ├── _layout.tsx             # Stack 布局
│   ├── chats.tsx               # 聊天列表页面
│   ├── ai-settings.tsx         # AI 配置页面
│   ├── ai-core.tsx             # 核心文件管理
│   ├── ai-core/[id].tsx        # 核心文件详情/编辑
│   ├── onboarding.tsx           # 首次引导页面
│   ├── milestone-detail.tsx    # 里程碑详情
│   ├── daily-log-detail.tsx    # 每日日志详情
│   ├── reflection-detail.tsx   # 反思详情
│   ├── reflection-history.tsx  # 反思历史
│   ├── personality-export.tsx  # 人格导出
│   └── personality-import.tsx  # 人格导入
├── (tab)/                      # Tab 导航（底部标签栏）
│   ├── _layout.tsx             # Tab 布局
│   ├── index.tsx               # 聊天 Tab (欢迎页)
│   ├── settings.tsx            # 设置 Tab
│   ├── milestones.tsx          # 里程碑 Tab
│   └── daily-logs.tsx          # 每日日志 Tab
└── _layout.tsx                 # 根布局
```

### 2.3 components/ 目录 (组件)

```
components/
├── ui/                         # 通用 UI 组件
│   ├── button.tsx              # 按钮
│   ├── input.tsx               # 输入框
│   ├── textarea.tsx            # 文本域
│   ├── switch.tsx               # 开关 (重要：使用此组件代替 RN Switch)
│   ├── select.tsx              # 选择器
│   ├── dialog.tsx               # 对话框
│   ├── alert.tsx                # 警告框
│   ├── card.tsx                 # 卡片
│   ├── avatar.tsx               # 头像
│   ├── badge.tsx                # 徽章
│   ├── TopBar.tsx               # 顶部导航栏
│   ├── loading.tsx             # 加载组件
│   ├── loading-spinner.tsx     # 加载动画
│   ├── error-boundary.tsx      # 错误边界
│   └── ...                     # 其他 20+ 组件
└── chat/                       # 聊天相关组件
    ├── MessageBubble.tsx       # 消息气泡 (支持 Markdown)
    ├── ChatInput.tsx          # 聊天输入框
    ├── MarkdownRenderer.tsx    # Markdown 渲染器
    ├── ConversationSummary.tsx # 对话摘要
    └── AIStatusIndicator.tsx   # AI 状态指示器
```

### 2.4 services/ 目录 (业务服务)

```
services/
├── ai.ts                       # AI 服务 - 配置、流式响应、工具调用
├── memory.ts                   # 记忆系统 - 短期/长期记忆、触发机制
├── personality.ts              # 人格文件生成
├── personality-manager.ts      # 人格管理
├── workspace.ts                # 工作区文件管理
├── summarizer.ts              # 摘要生成
├── self-improvement.ts        # AI 自我完善
├── milestone-storage.ts       # 里程碑存储
└── onboarding.ts             # 引导流程
```

### 2.5 lib/ 目录 (工具库)

```
lib/
├── chat.ts                    # 消息类型定义 (Message, MessageRole)
├── message-store.ts            # 消息持久化存储 (SQLite)
├── window.ts                  # 滑动窗口实现
├── database.ts                # SQLite 数据库
├── utils.ts                   # 工具函数 (cn() - Tailwind 类名合并)
└── theme.ts                  # 主题系统
```

---

## 3. 核心模块说明

### 3.1 AI 服务 (services/ai.ts)

AI 服务是应用的核心，负责与 AI API 的交互。

#### 主要功能

- **多提供商支持**: SiliconFlow, OpenAI, DeepSeek, 自定义
- **流式响应**: 使用 `sendMessageStream()` 函数实现流式输出
- **工具调用**: 支持 AI 读取/写入工作区文件 (Function Calling)
- **配置管理**: API 密钥安全存储

#### 关键接口

```typescript
// AI 配置接口
interface AIConfig {
  provider: ProviderType;      // 服务商类型
  apiEndpoint: string;         // API 端点
  apiKey?: string;             // API 密钥
  model: string;               // 模型名称
  streaming: boolean;          // 是否流式输出
  displayMarkdown: boolean;    // 是否渲染 Markdown
  codeHighlighting: boolean;  // 是否代码高亮
}

// 提供商类型
type ProviderType = 'siliconflow' | 'openai' | 'deepseek' | 'custom';
```

#### 关键函数

| 函数 | 说明 |
|------|------|
| `loadConfig()` | 从安全存储加载 AI 配置 |
| `saveConfig(config)` | 保存 AI 配置到安全存储 |
| `createProvider(config)` | 创建 OpenAI 兼容的 Provider |
| `sendMessageStream(config, messages)` | 流式发送消息 |
| `sendMessageStreamWithTools(config, messages)` | 带工具调用的流式响应 |
| `createTools()` | 创建工具定义 (readFile, writeFile, appendFile) |
| `validateConfig(config)` | 验证 API 配置是否有效 |

#### 工具定义

AI 可以调用以下工具操作工作区文件:

```typescript
// 读取文件
readFile({ path: 'SOUL.md' | 'MEMORY.md' | 'YYYY-MM-DD.md' })

// 写入文件
writeFile({ path: string, content: string })

// 追加内容
appendFile({ path: string, content: string })
```

---

### 3.2 记忆系统 (services/memory.ts)

记忆系统采用混合架构，结合了关键词触发和 AI 分析。

#### 记忆类型

```typescript
type MemoryType = 'fact' | 'preference' | 'event' | 'relationship';
```

- **fact**: 客观事实 (名字、生日、地点等)
- **preference**: 偏好喜欢/厌恶 (爱好、食物、颜色等)
- **event**: 重要事件 (经历、里程碑等)
- **relationship**: 关系信息 (与用户的关系、共同经历等)

#### 记忆项结构

```typescript
interface MemoryItem {
  type: MemoryType;
  content: string;
  importance: number;    // 0-1，越高越重要
  createdAt: string;    // 创建时间 YYYY-MM-DD
  source: string;       // 来源对话
}
```

#### 触发机制

```typescript
type TriggerType = 'keyword' | 'agent' | 'auto';
```

- **keyword**: 仅当用户消息包含关键词时触发
- **agent**: AI 分析每次对话 (Always-on)
- **auto**: 关键词或 AI 判断

#### 关键词列表

```typescript
const MEMORY_KEYWORDS = [
  '记住', '请记住', '帮我记住', '我的名字', '我叫',
  '我喜欢', '我讨厌', '我的爱好', '我的生日', ...
];
```

#### 关键函数

| 函数 | 说明 |
|------|------|
| `containsMemoryKeyword(text)` | 检测是否包含记忆关键词 |
| `analyzeConversationWithAI(config, userMessage, aiResponse)` | AI 分析对话提取记忆 |
| `saveToMemory(item)` | 保存到长期记忆 (带去重) |
| `saveToDailyLog(userMessage, aiResponse)` | 保存到每日日志 |
| `processMemoryTrigger(triggerType, config, ...)` | 处理记忆触发 |
| `searchMemories(query)` | 搜索记忆 |
| `getAllMemories()` | 获取所有记忆 |
| `deduplicateMemories()` | 清理重复记忆 |

---

### 3.3 人格系统 (services/workspace.ts)

人格系统基于文件存储，遵循"一切皆文件"的原则。

#### 核心文件

```
workspace/
├── SOUL.md         # 人格价值观 - 你是谁？核心价值观是什么？
├── IDENTITY.md     # 身份信息 - 名字、性格、说话风格
├── USER.md         # 用户画像 - 用户的基本信息、偏好、习惯
├── AGENTS.md       # 行为协议 - 记忆规则、交流规则、边界规则
├── MEMORY.md       # 长期核心记忆 - 重要事实、偏好、关系、事件
└── memory/
    └── YYYY-MM-DD.md  # 每日日志
```

#### 关键函数

```typescript
// 工作区路径
getWorkspaceUri()          // 获取工作区根目录
getCoreFileUri(fileName)   // 获取核心文件路径
getDailyLogUri(date)       // 获取每日日志路径

// 文件操作
readCoreFile(fileName)     // 读取核心文件
writeCoreFile(fileName, content)  // 写入核心文件
appendCoreFile(fileName, content)  // 追加到核心文件

// 每日日志
readDailyLog(date)         // 读取指定日期日志
appendDailyLog(content, date)  // 追加日志
listDailyLogs()            // 获取所有日志文件列表

// 初始化
initWorkspace()            // 初始化工作区
createDefaultCoreFiles()   // 创建默认核心文件
createBootstrapTemplate()  // 创建引导模板
```

---

### 3.4 消息系统 (lib/)

#### 消息类型 (lib/chat.ts)

```typescript
type MessageRole = 'user' | 'ai';

interface Message {
  id: string;
  role: MessageRole;
  content: string;
  reasoning?: string;   // 推理内容 (思考过程)
  timestamp: Date;
}
```

#### 消息存储 (lib/message-store.ts)

- 使用 SQLite 持久化消息
- 支持分页查询

#### 滑动窗口 (lib/window.ts)

管理会话内消息数量，避免超出上下文限制:

- `createWindowState()` - 创建窗口状态
- `addMessageToWindow()` - 添加消息到窗口
- `shouldGenerateSummary()` - 判断是否需要生成摘要
- `formatMessagesForAI()` - 格式化消息给 AI

---

## 4. 开发规范

### 4.1 UI 开发规范

#### 基本规则

1. **语言**: 所有 UI 文本使用中文
2. **布局**: 使用 NativeWind (Tailwind CSS) 进行样式管理
3. **间距**: 使用 `gap` 代替 `space-y` (NativeWind 不支持 space-y)

#### 组件使用

```tsx
// 正确：使用 Pressable
<Pressable onPress={handlePress}>
  <Text>点击我</Text>
</Pressable>

// 错误：避免使用 Touchable
<TouchableOpacity>...</TouchableOpacity>
```

```tsx
// 正确：使用项目提供的 switch 组件
import { Switch } from '@/components/ui/switch';
<Switch checked={value} onCheckedChange={setValue} />

// 错误：不要使用 React Native 的 Switch
<Switch value={value} onValueChange={setValue} />
```

#### TopBar 组件

Stack 页面应使用 TopBar 组件作为导航:

```tsx
import { TopBar } from '@/components/ui/TopBar';

<TopBar
  title="页面标题"
  showBack
  onBack={() => router.back()}
  showThemeToggle
  rightElement={
    <Button size="sm" onPress={handleSave}>
      <Text>保存</Text>
    </Button>
  }
/>
```

### 4.2 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `MessageBubble.tsx` |
| 工具函数文件 | camelCase | `messageStore.ts` |
| 接口/类型 | PascalCase | `AIConfig`, `Message` |
| 常量 | UPPER_SNAKE_CASE | `CORE_FILES`, `MEMORY_KEYWORDS` |
| 函数 | camelCase | `sendMessageStream()` |

### 4.3 代码组织

#### 导入顺序

```typescript
// 1. React/React Native 导入
import React from 'react';
import { View, Text, Pressable } from 'react-native';

// 2. 第三方库导入
import { useState, useEffect } from 'react';
import { router } from 'expo-router';

// 3. 项目导入
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { TopBar } from '@/components/ui/TopBar';

// 4. 服务导入
import { sendMessageStream } from '@/services/ai';
import { saveToMemory } from '@/services/memory';
```

#### 组件结构

```tsx
// 组件文件结构
import React from 'react';
import { View, Text } from 'react-native';

// 类型定义
interface Props {
  title: string;
}

// 组件定义
export function MyComponent({ title }: Props) {
  // 状态
  const [value, setValue] = useState('');

  // 回调
  const handlePress = () => {
    // ...
  };

  // 渲染
  return (
    <View>
      <Text>{title}</Text>
    </View>
  );
}
```

### 4.4 文件路径别名

项目配置了 TypeScript 路径别名:

| 别名 | 路径 |
|------|------|
| `@/` | 项目根目录 `/home/liumx/project/online/` |
| `@/components` | `components/` |
| `@/lib` | `lib/` |
| `@/services` | `services/` |

使用示例:
```typescript
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { sendMessageStream } from '@/services/ai';
```

---

## 5. 常用命令

### 5.1 开发命令

```bash
# 启动 Expo 开发服务器
npm run dev

# 运行在 Android 模拟器
npm run android

# 运行在 iOS 模拟器 (Mac only)
npm run ios

# 运行在浏览器
npm run web
```

### 5.2 构建与检查

```bash
# 清理并重新构建
npm run clean

# 代码检查
npm run lint
```

### 5.3 添加组件

使用 React Native Reusables 添加新组件:

```bash
npx react-native-reusables/cli@latest add [component-name]
```

支持的组件: button, input, switch, dialog, card, avatar 等。

---

## 6. 工作流程

### 6.1 开始工作前

1. **阅读文档**: 查看 `@docs/PRODUCT.md` 和 `@docs/TODO.md` 了解项目进度和待办事项
2. **确认任务**: 根据文档确定需要完成的任务优先级

### 6.2 工作完成后

1. **更新文档**: 同步更新 `@docs/TODO.md` 中已完成的项目 (标记 ✅)
2. **版本更新**: 如有必要更新 `@docs/PRODUCT.md` 中的版本号和日期

---

## 7. 关键文件速查

| 文件 | 说明 |
|------|------|
| `services/ai.ts` | AI 配置、流式响应、工具调用 |
| `services/memory.ts` | 记忆系统、分析、存储 |
| `services/workspace.ts` | 工作区文件管理 |
| `lib/chat.ts` | 消息类型定义 |
| `lib/message-store.ts` | 消息持久化 |
| `lib/window.ts` | 滑动窗口管理 |
| `lib/utils.ts` | 工具函数 (cn() 等) |
| `components/ui/TopBar.tsx` | 顶部导航栏 |
| `components/chat/MessageBubble.tsx` | 消息气泡 |
| `components/chat/ChatInput.tsx` | 聊天输入框 |
| `app/(tab)/index.tsx` | 聊天 Tab 页面 |
| `app/(stack)/chats.tsx` | 聊天详情页面 |

---

## 8. 常见问题

### Q: 如何添加新的 UI 组件?

使用 React Native Reusables:
```bash
npx react-native-reusables/cli@latest add button
```

### Q: 如何添加新的 AI 提供商?

在 `services/ai.ts` 中:
1. 在 `PROVIDERS` 数组中添加提供商信息
2. 在 `PROVIDER_MODELS` 中添加模型列表
3. 在 `createProvider()` 函数中添加支持

### Q: 如何修改人格文件?

直接编辑工作区目录下的 Markdown 文件:
- `<App Document>/workspace/SOUL.md`
- `<App Document>/workspace/IDENTITY.md`
- 等等

### Q: 如何调试 AI 响应?

在 `services/ai.ts` 中启用调试日志:
```typescript
console.log('=== AI Request ===');
console.log('Endpoint:', `${config.apiEndpoint}/v1`);
console.log('Model:', config.model);
```
