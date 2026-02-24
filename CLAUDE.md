# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Companion AI Application (陪伴型AI应用)** built with Expo and React Native. Supports iOS, Android, and Web.

**Product Vision**: Create a warm, emotionally intelligent AI companion that builds lasting relationships through deep memory management and emotional understanding.

## 工作流程

### 开始工作前
1. **阅读文档**：查看 `@docs/PRODUCT.md` 和 `@docs/TODO.md` 了解项目当前进度和待办事项
2. **确认任务**：根据文档确定需要完成的任务优先级

### 工作完成后
1. **更新文档**：同步更新 `@docs/TODO.md` 中已完成的项目（标记 ✅）
2. **版本更新**：如有必要更新 `@docs/PRODUCT.md` 中的版本号和日期

**Companion AI Application (陪伴型AI应用)** built with Expo and React Native. Supports iOS, Android, and Web.

**Product Vision**: Create a warm, emotionally intelligent AI companion that builds lasting relationships through deep memory management and emotional understanding.

## Architecture

### Core Concept
- **BYOK (Bring Your Own Key)**: App connects directly to OpenAI-compatible APIs. No backend required.
- **Everything as Files**: Following OpenClaw architecture, personality and memory stored as local Markdown files.
- **Hybrid Memory**: Vector search (fine-grained recall) + Daily logs (long-term archiving).

### Tech Stack
- **Framework**: React Native (Expo)
- **AI SDK**: Vercel AI SDK (`ai`, `@ai-sdk/openai`) - current implementation uses SiliconFlow API
- **Storage**: `expo-file-system` (personality/logs), `expo-sqlite` (vector memory index)
- **UI**: NativeWind (Tailwind CSS), React Native Reusables, markdown-to-jsx

### Directory Structure
- **File-based routing**: Routes in `app/` using Expo Router
- **Tab Navigation**: 聊天 (Chat), 记忆 (Memory), 设置 (Settings)
- **Stack Navigation**: Chat and settings detail pages in `app/(stack)/`
- **Components**: `components/ui/` (reusables), `components/chat/` (chat-specific)
- **Workspace**: `<App Document>/workspace/` - personality and memory files

### Workspace Files
```
workspace/
├── SOUL.md          # Personality values (who you are)
├── IDENTITY.md      # Identity info (name, style, emoji)
├── USER.md          # User profile
├── AGENTS.md        # Behavior protocols
└── memory/
    ├── MEMORY.md      # Long-term core memories
    └── YYYY-MM-DD.md  # Daily logs
```

## Commands

```bash
# Development
npm run dev              # Start Expo dev server
npm run android          # Run on Android emulator
npm run ios              # Run on iOS simulator (Mac only)
npm run web              # Run in browser

# Build & Lint
npm run clean            # Clean rebuild
npm run lint             # Lint code
```

## Key Files

- `services/ai.ts`: AI configuration, provider creation, and API calls
- `lib/chat.ts`: Chat types (Message, MessageRole)
- `lib/utils.ts`: `cn()` utility for Tailwind class merging
- `components/chat/MessageBubble.tsx`: Chat bubble with Markdown support
- `components/chat/ChatInput.tsx`: Chat input component
- `app/(tab)/index.tsx`: Welcome/Chat tab page
- `app/(stack)/chats.tsx`: Chat detail page with FlashList

## AI Implementation

**Configuration**: `services/ai.ts` handles all AI-related functionality:
- **Providers**: SiliconFlow, OpenAI, DeepSeek, Custom
- **Models**: Pre-defined model lists per provider
- **Storage**: expo-secure-store for API keys
- **Streaming**: Using `sendMessageStream()` function

**Key Functions**:
- `loadConfig()`: Load saved AI configuration
- `saveConfig(config)`: Save AI configuration
- `createProvider(config)`: Create OpenAI-compatible provider
- `sendMessageStream(config, messages)`: Stream AI responses
- `validateConfig(config)`: Test API connection

## Development Guidelines

### UI Patterns
- Use Chinese for all UI text
- Use TopBar component for stack screens with centered title, back button
- Use `Pressable` instead of Touchable components
- Use `@/components/ui/switch` for toggles (NOT React Native's Switch)
- Use `gap` instead of `space-y` (NativeWind doesn't support space-y)

### TopBar Usage
```tsx
<TopBar
  title="页面标题"
  showBack
  onBack={() => router.back()}
  showThemeToggle
  rightElement={<Button size="sm" onPress={handleSave}><Text>保存</Text></Button>}
/>
```

## Path Aliases

Configured in `tsconfig.json`:
- `@/` → project root
- `@/components` → `components/`
- `@/lib` → `lib/`

## 开发流程（Agent Team）

### 团队角色
- **PM (项目经理)**: 负责分析需求、制定方案、分配任务
- **Developer (开发1)**: 负责功能开发和代码实现
- **Developer2 (开发2)**: 协助开发工作
- **UI Developer (UI开发)**: 负责界面设计和实现

### 工作流程
1. **用户提出需求** → 我创建Agent Team
2. **PM分析需求** → 完善方案，分配任务给Developer
3. **Developer执行开发** → 完成后报告结果
4. **我验证结果** → 确认任务完成

### 任务分配方式
- 我通过SendMessage工具给对应agent分配任务
- agent完成任务后发送idle通知
- 我检查代码确认任务完成

### 文档维护
- 功能文档: `@docs/` 目录下的各模块文档
- 产品进度: `@docs/TODO.md`
- 产品愿景: `@docs/PRODUCT.md`

---

## Adding Components

```bash
npx react-native-reusables/cli@latest add [component-name]
```
