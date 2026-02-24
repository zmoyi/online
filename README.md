# Online - 陪伴型AI应用

> 时刻在线，永远陪伴

一款有温度的 AI 陪伴应用 built with Expo and React Native.

## 特性

- **AI 聊天** - 与 AI 进行自然对话，支持 Markdown 渲染
- **记忆系统** - 三层记忆架构（向量记忆/日常日志/里程碑），记住你们之间的点点滴滴
- **人格定制** - 基于 Markdown 文件的人格配置
- **多模型支持** - 支持 OpenAI 兼容 API 的多种模型
- **主题切换** - 支持浅色/深色主题
- **反思功能** - AI 自动总结对话要点

## 技术栈

- **框架**: React Native + Expo
- **导航**: Expo Router (文件路由)
- **UI**: React Native Reusables + NativeWind (Tailwind CSS)
- **AI**: Vercel AI SDK + OpenAI 兼容 API
- **存储**: expo-file-system (人格/日志), expo-sqlite (向量索引)
- **图标**: Lucide React Native
- **渲染**: markdown-to-jsx

## 快速开始

### 前置要求

- Node.js 18+
- npm 或 yarn
- Expo CLI

### 安装

```bash
# 克隆项目
git clone https://github.com/your-username/online.git
cd online

# 安装依赖
npm install
# 或
yarn install
```

### 配置

1. 复制环境变量模板：
   ```bash
   cp .env.example .env
   ```

2. 编辑 `.env` 文件，添加你的 API Key：
   ```
   EXPO_PUBLIC_SILICONFLOW_API_KEY=your_api_key_here
   ```

   支持的 API 提供商：
   - [SiliconFlow](https://siliconflow.cn) (推荐)
   - [OpenAI](https://openai.com)
   - [DeepSeek](https://deepseek.com)
   - 自定义 OpenAI 兼容 API

3. 启动开发服务器：
   ```bash
   npm run dev
   ```

### 运行

```bash
npm run android   # Android 模拟器
npm run ios       # iOS 模拟器 (仅 Mac)
npm run web       # 浏览器
```

## 项目结构

```
online/
├── app/                 # 页面路由 (Expo Router)
│   ├── (tab)/          # Tab 导航页面
│   │   ├── index.tsx   # 聊天/欢迎页
│   │   ├── emotions.tsx    # 情感页面
│   │   ├── milestones.tsx  # 里程碑页面
│   │   ├── daily-logs.tsx  # 日常日志页面
│   │   └── settings.tsx    # 设置页面
│   └── (stack)/        # Stack 导航页面
│       ├── chats.tsx           # 聊天列表页
│       ├── chat.tsx            # 聊天详情页
│       ├── ai-settings.tsx     # AI 设置页
│       ├── ai-core/            # AI 核心文件管理
│       ├── milestone-detail.tsx
│       ├── daily-log-detail.tsx
│       ├── reflection-detail.tsx
│       ├── reflection-history.tsx
│       └── ...
├── components/         # 组件
│   ├── ui/            # 通用 UI 组件
│   └── chat/          # 聊天相关组件
├── lib/               # 工具库
│   ├── ai.ts          # AI API 调用
│   ├── chat.ts        # 聊天类型定义
│   └── utils.ts       # 工具函数
├── services/          # 服务层
│   └── ai.ts          # AI 配置和调用
└── workspace/         # 人格和记忆文件 (用户数据)
```

## 配置 AI

在应用内设置页面配置：

1. 选择 API 提供商 (SiliconFlow / OpenAI / DeepSeek / 自定义)
2. 输入 API Key
3. 选择使用的模型
4. 开始聊天

### 支持的模型

- DeepSeek R1 / V3 / V2.5
- Qwen3 32B / 8B
- GLM-4 9B / Plus
- GPT-4o / GPT-4o Mini
- Claude Sonnet 4

## 人格配置

你可以通过编辑 `workspace/` 目录下的 Markdown 文件来定制 AI 的人格：

- `SOUL.md` - 核心价值观
- `IDENTITY.md` - 身份信息 (名字、风格、表情)
- `USER.md` - 用户画像
- `AGENTS.md` - 行为规范

## 文档

详细的功能设计和开发文档请查看 `docs/` 目录：

- [PRODUCT.md](docs/PRODUCT.md) - 产品概述和愿景
- [TODO.md](docs/TODO.md) - 开发计划和待办事项
- [01-AI配置系统.md](docs/01-AI配置系统.md) - AI 配置系统设计
- [02-聊天系统.md](docs/02-聊天系统.md) - 聊天功能设计
- [03-记忆系统.md](docs/03-记忆系统.md) - 记忆系统设计
- [04-人格系统.md](docs/04-人格系统.md) - 人格定制系统
- [05-自我改进系统.md](docs/05-自我改进系统.md) - AI 自我改进机制
- [06-里程碑系统.md](docs/06-里程碑系统.md) - 里程碑功能设计
- [07-工作区管理.md](docs/07-工作区管理.md) - 工作区文件管理

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License - 查看 [LICENSE](LICENSE) 文件了解详情
