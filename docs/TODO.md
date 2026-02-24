# 开发待办事项 (TODO)

> 陪伴型AI应用 - Online

---

## 一、基础架构 ✅ 已完成

### 1.1 项目初始化

- [x] 创建 Expo 项目
- [x] 配置 NativeWind (Tailwind CSS)
- [x] 安装 React Native Reusables
- [x] 配置 Expo Router 文件路由
- [x] 设置主题系统 (light/dark mode)

### 1.2 UI 组件库

- [x] Button 按钮组件
- [x] Text 文本组件
- [x] Icon 图标组件
- [x] TopBar 顶部导航栏
- [x] 其他 30+ 组件 (见 components/ui/)

### 1.3 布局系统

- [x] 根布局 (_layout.tsx)
- [x] Tab 导航布局
- [x] 自定义底部导航栏
- [x] 状态栏集成

---

## 二、页面开发 ✅ 已完成

### 2.1 聊天页面 (Chat)

- [x] 欢迎页面 UI (app/(tab)/index.tsx)
- [x] 聊天详情页面 (app/(stack)/chats.tsx)
  - [x] 消息列表组件
  - [x] 消息气泡组件
  - [x] 输入框组件
  - [x] 发送按钮
- [x] 聊天功能
  - [x] 消息状态管理
  - [x] 发送消息处理
  - [x] AI 回复 (流式/非流式)

### 2.2 记忆页面 (Memory)

- [x] 里程碑列表 UI (app/(tab)/milestones.tsx)
- [x] 里程碑详情 (app/(stack)/milestone-detail.tsx)
- [x] 添加里程碑功能 (AI自动生成 + 手动添加)

### 2.3 设置页面 (Settings)

- [x] AI 配置选项
  - [x] 当前使用模型展示
  - [x] AI模型配置入口 (app/(stack)/ai-settings.tsx)
  - [x] AI人格查看入口 (app/(stack)/ai-core.tsx)
- [x] 人格管理选项
  - [x] 人格导入/导出 UI
  - [x] 重置人格 UI

---

## 三、API 配置系统 ✅ 已完成

### 3.1 服务商选择

- [x] 创建预设服务商列表（硅基流动、OpenAI、DeepSeek 官方）
- [x] 服务商选择 UI 组件
- [x] 服务商切换逻辑

### 3.2 自定义端点

- [x] 自定义端点输入界面
- [x] 端点 URL 验证（通过测试连接）
- [x] 自定义配置保存

### 3.3 API Key 管理

- [x] API Key 输入界面（密码形式）
- [x] Key 加密存储 (expo-secure-store)
- [x] Key 显隐切换
- [x] Key 验证测试（使用 onError 回调）

### 3.4 模型配置

- [x] 预设模型列表（根据服务商）
- [x] 模型选择器
- [x] 模型参数配置（温度、最大 token 等）

---

## 四、聊天功能完善 ✅ 已完成

### 4.1 消息组件

- [x] 使用 FlashList 替代 ScrollView
- [x] MessageBubble 消息气泡组件
- [x] ChatInput 输入框组件
- [x] Markdown 渲染支持

### 4.2 消息存储

- [x] 消息数据结构设计（已有 Message 类型）
- [x] 本地消息持久化存储 (expo-sqlite)
- [x] 消息加载逻辑
- [x] 消息分页加载

### 4.2 对话历史处理

- [x] 滑动窗口实现（默认 20 条）
  - [x] 窗口大小配置
  - [x] 窗口滑动逻辑
- [x] 摘要生成器
  - [x] 历史消息压缩算法
  - [x] 摘要格式定义
- [x] 同时发送模式
  - [x] 滑动窗口内容 + 摘要组合
  - [x] Prompt 优化

### 4.3 Markdown 渲染 ✅ 已完成

- [x] Markdown 解析库集成
- [x] 消息气泡支持 Markdown
- [x] 代码块渲染
- [x] 链接和图片处理

---

## 五、记忆系统 ✅ 已完成

### 5.1 本地存储设计

- [x] 工作区目录初始化
- [x] 目录结构创建逻辑
- [x] 文件读写封装

### 5.2 短期记忆（会话内）

- [x] 滑动窗口保留最近 N 条对话 (lib/window.ts)
- [x] 摘要生成器将历史压缩 (services/summarizer.ts)
- [x] 上下文组装逻辑 (prepareMessages 函数)

### 5.3 长期记忆存储

- [x] MEMORY.md 结构设计
- [x] 每日日志 YYYY-MM-DD.md
- [x] 记忆写入接口
- [x] 记忆读取接口

### 5.4 触发记忆逻辑 ✅ 已完成

- [x] 自动判断（AI 认为重要）
- [x] 关键词触发检测
  - [x] 关键词列表：记住、我的名字是...
  - [x] 触发时自动保存
- [x] 异步 Agent 分析
  - [x] 每次消息后调用 AI 分析
  - [x] 输出结构化内容
  - [x] 结构化格式：
    ```typescript
    interface MemoryItem {
      type: "fact" | "preference" | "event" | "relationship";
      content: string;
      importance: number; // 0-1
      createdAt: string;
      source: string; // 来源对话
    }
    ```

### 5.5 记忆导出

- [x] 导出记忆文件功能
- [x] 导出格式（Markdown / JSON）

---

## 六、人格系统 ✅ 已完成

### 6.1 首次引导 ✅ 已完成

- [x] 引导入口检测（首次安装）
- [x] 步骤一：基础信息
  - [x] AI 名字输入
  - [x] 性别选择
  - [x] 性格描述
- [x] 步骤二：背景故事
  - [x] 出身设定
  - [x] 经历设定
  - [x] 目标设定
- [x] 步骤三：关系定义
  - [x] 关系类型选择
  - [x] 相处模式设定

### 6.2 人格文件生成

- [x] SOUL.md 模板生成 (lib/personality.ts)
- [x] IDENTITY.md 模板生成
- [x] USER.md 模板生成
- [x] AGENTS.md 模板生成
- [x] 聊天页面自动加载人格文件 (app/(stack)/chats.tsx)

### 6.3 AI 自我完善

- [x] 每天总结更新
  - [x] 定时任务检测
  - [x] 总结生成逻辑
  - [x] 文件更新接口
- [x] 触发更新
  - [x] 重要新信息检测
  - [x] 实时更新逻辑

### 6.4 AI 工具调用系统

- [x] 工具定义 (readFile, writeFile, appendFile)
  - [x] 定义 OpenAI 格式的工具 schema
  - [x] 实现文件读取工具
  - [x] 实现文件写入工具
  - [x] 实现文件追加工具
- [x] 工具执行系统
  - [x] 创建 sendMessageStreamWithTools 函数
  - [x] 处理工具调用循环
  - [x] 集成到聊天页面
- [x] 工具调用兼容性修复
  - [x] 添加模型能力检测 (doesModelSupportTools 函数)
  - [x] 引导流程适配：模型不支持工具时由后端生成人格文件
  - [x] 更新 BOOTSTRAP.md 引导策略（移除工具调用要求）
- [x] **扩展 AI 工具 (新增)**
  - [x] memory_search: 搜索长期记忆
  - [x] memory_get: 获取长期记忆列表
  - [x] memory_write: 保存重要信息到长期记忆
  - [x] get_personality: 获取人格设置信息
  - [x] 会话级别的记忆和人格共享控制

### 6.5 人格导出

- [x] 导出人格文件功能
- [x] 打包导出（ZIP）

---

## 六-二、会话管理系统 (Session Manager) ✅ 已完成

### 6.2.1 会话数据库

- [x] 会话表结构设计 (sessions.db)
- [x] 会话状态管理 (active/archived/deleted)
- [x] 会话消息计数
- [x] 会话最后消息时间戳

### 6.2.2 会话 CRUD 操作

- [x] 创建新会话 (createSession)
- [x] 获取会话详情 (getSession)
- [x] 获取活动会话列表 (getActiveSessions)
- [x] 更新会话信息 (updateSession)
- [x] 删除会话 (deleteSession - 软删除)
- [x] 归档/恢复会话

### 6.2.3 会话切换机制

- [x] 设置当前活动会话 (setCurrentSession)
- [x] 获取当前会话 (getCurrentSession)
- [x] 清除当前会话 (clearCurrentSession)
- [x] 获取或创建默认会话 (getOrCreateDefaultSession)

### 6.2.4 共享记忆和人格

- [x] 会话级别的记忆共享开关 (shareMemory)
- [x] 会话级别的人格共享开关 (sharePersonality)
- [x] 动态读取当前会话的共享设置
- [x] AI 工具中集成共享设置检查

### 6.2.5 会话搜索和清理

- [x] 按标题/描述搜索会话
- [x] 清理归档会话
- [x] 永久删除会话
- [x] 导出会话数据

## 七、记忆里程碑 ✅ 已完成

### 7.1 里程碑时间线

- [x] 时间线 UI 组件 (app/(tab)/milestones.tsx)
- [x] 里程碑卡片设计
- [x] 时间排序展示

### 7.2 AI 总结

- [x] 长期记忆读取 (lib/milestone-storage.ts)
- [x] 总结算法
- [x] 里程碑生成逻辑 (createMilestoneFromAI 函数)

### 7.3 里程碑详情

- [x] 详情展示页面 (app/(stack)/milestone-detail.tsx)
- [x] 关联记忆查看
- [x] 里程碑分类筛选

---

## 八、用户体验

### 8.1 主题系统

- [x] 深色/浅色主题切换
- [x] 主题持久化
- [x] 跟随系统主题

### 8.2 动画效果

- [x] 页面切换动画 (React Navigation)
- [x] 消息出现动画 (MessageBubble)
- [x] 按钮点击反馈

### 8.3 无障碍 ✅ 已完成

- [x] 屏幕阅读器支持
- [x] 触摸目标大小
- [x] 对比度检查

---

## 开发优先级

### P0 (必须完成) ✅ 已完成

1. [x] 聊天页面完整功能
2. [x] AI 对接
3. [x] API 配置系统
4. [x] 消息存储

### P1 (重要) ✅ 已完成

1. [x] 滑动窗口 + 摘要
2. [x] 记忆系统基础
3. [x] 首次引导
4. [x] Markdown 渲染
5. [x] 主题持久化
6. [x] 人格系统完善
7. [x] 记忆里程碑

### P2 (优化) - 规划中

8. 动画效果完善
9. 高级功能

---

## 技术债务

- [x] 添加 expo-image 用于图片展示
- [x] 组件类型定义完善
- [x] 错误边界处理
- [x] Loading 状态组件

### 文档编写

- [x] 01-产品架构.md
- [x] 02-AI对话系统.md
- [x] 03-记忆系统.md
- [x] 04-人格系统.md
- [x] 05-自我改进系统.md
- [x] 06-里程碑系统.md
- [x] 07-工作区管理.md

---

## 九、AI SDK 重构（已完成）

### 9.1 统一服务入口

- [x] 创建 AI 统一服务入口 (services/ai/AIService.ts)
- [x] 统一 AIConfig 配置类型
- [x] 统一 provider 创建逻辑
- [x] 统一错误处理

### 9.2 工具系统重构

- [x] 重构工具定义系统 (services/ai/tools.ts)
- [x] 抽离工具执行器
- [x] 统一工具 schema 定义
- [x] 工具复用机制

### 9.3 提示词管理

- [x] 创建提示词集中管理 (services/ai/prompts.ts)
- [x] 记忆分析提示词
- [x] 摘要生成提示词
- [x] 里程碑分析提示词
- [x] 自我反省提示词

### 9.4 服务重构

- [x] 重构记忆服务 (services/memory.ts)
- [x] 重构自我完善服务 (services/self-improvement.ts)
- [x] 重构摘要服务 (services/summarizer.ts)
- [x] 重构里程碑存储服务 (services/milestone-storage.ts)

---

## 十、新功能开发

### 10.1 消息搜索功能

- [x] 搜索页面 (app/(stack)/message-search.tsx)
- [x] 搜索输入框（带防抖）
- [x] 搜索结果展示
- [x] 搜索入口（聊天页面顶部导航栏）
- [x] 使用现有 searchMessages 接口

### 10.2 动态遗忘机制

- [x] 创建 ForgettingCurve.ts 服务 (services/memory/ForgettingCurve.ts)
- [x] 实现遗忘曲线算法：R = e^(-t/S)
- [x] 实现时间衰减功能（半衰期30天）
- [x] 实现AI判断是否遗忘的逻辑
- [x] 在AI对话流程中集成遗忘检查（每20轮对话检查一次）

### 10.3 情绪统计功能

- [x] 创建情绪分析服务 (services/emotion-analysis.ts)
- [x] 支持12种情绪类型：happy/sad/anxious/angry/neutral/excited/calm/fearful/confused/hopeful/grateful/lonely
- [x] 在数据库中添加情绪记录表
- [x] 在聊天消息发送后自动分析用户情绪
- [x] 情绪统计展示页面 (app/(tab)/emotions.tsx)
- [x] 支持时间范围选择（7/14/30/90天）
- [x] 情绪趋势图展示
- [x] 情绪分布柱状图
- [x] 情绪分类统计（积极/中性/消极）
- [x] Tab导航栏添加情绪入口

### 10.4

- [x 反思系统完善] 反思历史页面 (app/(stack)/reflection-history.tsx)
- [x] 反思详情页面 (app/(stack)/reflection-detail.tsx)
- [x] AI生成反思功能集成
- [x] 每日日志查看功能

### 10.5 代码质量修复

- [x] 空Catch块添加错误日志 (workspace.ts, theme.ts)
- [x] 数据库初始化竞态条件修复 (database.ts)
- [x] 重复关键词列表清理 (memory.ts)
- [x] 未使用导入移除 (workspace.ts chats.tsx)
- [x] 控制台日志优化 (从50+减少到15个)
- [x] 添加全局错误边界组件 (app/_layout.tsx)

---

**最后更新**: 2026年2月19日 (代码质量修复完成)
**项目**: Online - 陪伴型AI应用
