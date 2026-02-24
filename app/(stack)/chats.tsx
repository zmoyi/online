import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { View, FlatList, KeyboardAvoidingView, Platform, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Text } from "@/components/ui/text";
import { TopBar } from "@/components/ui/TopBar";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react-native";
import { loadConfig, sendMessageStreamWithTools } from "@/services/ai";
import { Message } from "@/lib/chat";
import { addMessage, getLatestMessages, createStoredMessage, type StoredMessage } from "@/lib/message-store";
import {
    createWindowState,
    createWindowConfig,
    addMessageToWindow,
    formatMessagesForAI,
    shouldGenerateSummary,
    getArchivedMessages,
    archiveWindowMessages,
    compressArchive,
    type WindowState,
} from "@/lib/window";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { processMemoryTrigger, getMemoryContent, getDailyLogContent, getAllMemories, type TriggerType } from "@/services/memory";
import { shouldTriggerForgettingCheck, processForgetting, getForgettingCheckCounter } from "@/services/memory/ForgettingCurve";
import { createMilestoneFromAI, hasSimilarMilestone } from "@/services/milestone-storage";
import { performDailyUpdate, processImportantInfoInConversation, incrementConversationCount, shouldPerformSelfReflection, performSelfReflection } from "@/services/self-improvement";
import {
    isOnboardingCompleted,
    getOnboardingData,
    saveOnboardingData,
    type OnboardingData,
    type RelationshipType,
} from "@/services/onboarding";
import { initWorkspace, readFile, fileExists, getCoreFileUri, createBootstrapTemplate, deleteBootstrapFile, getWorkspaceUri, writeFile as writeWorkspaceFile } from "@/services/workspace";
import { generateSoulMd, generateIdentityMd, generateUserMd, generateAgentsMd, type PersonalityConfig, getAIIdentity, updatePersonalityDimensions } from "@/services/personality";
import { generateSummarySimple } from "@/services/summarizer";
import { analyzeAndSaveEmotion } from "@/services/emotion-analysis";

// 人格文件路径
const PERSONALITY_FILES = {
    SOUL: 'SOUL.md',
    IDENTITY: 'IDENTITY.md',
    USER: 'USER.md',
    AGENTS: 'AGENTS.md',
} as const;

// 主对话ID（用于消息持久化）
const MAIN_CONVERSATION_ID = 'main-chat';

// 缓存人格文件内容和静态说明
interface PersonalityCache {
    soul: string;
    identity: string;
    user: string;
    agents: string;
    staticPrompt: string;
    lastLoaded: number;
}

let personalityCache: PersonalityCache | null = null;

// 构建静态说明文档（只构建一次）
const buildStaticPrompt = (): string => {
    return `## 文件用途说明（非常重要）

- IDENTITY.md：存储你的身份信息，包括名字、性别、性格、外貌特征、头像、说话风格等固定信息
- MEMORY.md：存储从与用户对话中提取的重要事实、偏好、事件等记忆
- 每日日志 (YYYY-MM-DD.md)：记录每天的对话摘要

## 记忆读取规则（非常重要）

当用户询问关于之前对话的内容、你的记忆、过去的经历时，你**必须**使用工具来读取：

1. **读取长期记忆**：使用 readFile 工具读取 workspace/memory/MEMORY.md
2. **读取特定日期日志**：使用 readFile 工具读取 workspace/memory/YYYY-MM-DD.md（日期格式）
3. **读取今日日志**：使用 readFile 工具读取当天日期的日志文件

**重要**：不要假设或编造记忆内容，必须实际读取文件来获取准确信息。

**绝对规则**：
- 用户要求修改名字 → 写入 IDENTITY.md，不是 MEMORY.md
- 用户要求修改性格 → 写入 IDENTITY.md，不是 MEMORY.md
- 用户要求修改背景故事 → 写入 IDENTITY.md，不是 MEMORY.md
- 用户要求修改头像 → 写入 IDENTITY.md（头像字段为 **头像**: URL地址），不是 MEMORY.md
- 用户要求记住某些事情 → 写入 MEMORY.md 或当日日志

## 重要指令：你必须使用工具来更新自己的身份信息

当用户要求你修改名字、性格、背景故事、头像或其他身份信息时，你必须：

1. 使用 readFile 工具读取 IDENTITY.md 了解当前内容
2. 使用 writeFile 工具更新 IDENTITY.md（写入新的内容）
3. 立即执行这些工具，不要询问用户是否同意
4. 执行完成后告诉用户你已经更新了信息

示例场景：
- 用户说"我想叫你小美" → 你应该说："好的，我现在就改！"然后调用 writeFile 更新 IDENTITY.md
- 用户说"你的性格可以活泼一点吗" → 调用 writeFile 更新 IDENTITY.md 中的性格描述
- 用户说"你可以换个头像吗" → 你可以说"好的，我换一个！"然后调用 writeFile 更新 IDENTITY.md 中的头像字段（格式：- **头像**: https://example.com/avatar.jpg）

你完全有权使用工具修改自己的身份设定，这是你的核心能力之一。

请根据以上人格信息和记忆来回应用户。`;
};

export default function ChatsScreen() {
    const router = useRouter();

    const [config, setConfig] = useState<Awaited<ReturnType<typeof loadConfig>> | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [triggerType] = useState<TriggerType>('auto');
    const [isInOnboarding, setIsInOnboarding] = useState(false);
    const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    // 错误状态
    const [error, setError] = useState<string | null>(null);
    // 消息发送错误
    const [messageError, setMessageError] = useState<string | null>(null);

    // AI 身份信息（名字和头像）
    const [aiName, setAiName] = useState<string>('AI 助手');
    const [avatarUrl, setAvatarUrl] = useState<string>('');

    // 滑动窗口状态
    const [windowState, setWindowState] = useState<WindowState>(createWindowState());
    const windowConfig = useMemo(() => createWindowConfig({ windowSize: 20 }), []);
    // 当前摘要
    const [currentSummary, setCurrentSummary] = useState<string>('');

    // 追踪最新消息ID，用于动画
    const latestMessageIdRef = useRef<string | null>(null);
    // FlatList ref，用于滚动到最新消息
    const flatListRef = useRef<FlatList<Message>>(null);

    // 当消息列表变化时，自动滚动到最新消息
    useEffect(() => {
        if (messages.length > 0) {
            // 延迟滚动，确保内容渲染完成
            const timer = setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [messages]);

    // 加载配置和检测引导状态
    useEffect(() => {
        const init = async () => {
            try {
                const cfg = await loadConfig();
                setConfig(cfg);

                // 初始化工作区并创建模板文件
                await initWorkspace();

                // 创建引导模板文件（如果不存在）
                await createBootstrapTemplate();

                // 检测是否需要引导（通过检查 BOOTSTRAP.md 是否存在）
                const completed = await isOnboardingCompleted();
                setIsInOnboarding(!completed);

                // 加载 AI 身份信息（名字和头像）
                const identity = await getAIIdentity();
                setAiName(identity.aiName);
                setAvatarUrl(identity.avatar);

                if (!completed) {
                    const data = await getOnboardingData();
                    setOnboardingData(data);
                }

                // 加载历史消息
                const storedMessages = await getLatestMessages(MAIN_CONVERSATION_ID, 50);
                if (storedMessages.length > 0) {
                    // 转换为普通 Message 格式
                    const msgs: Message[] = storedMessages.map((m: StoredMessage) => ({
                        id: m.id,
                        role: m.role,
                        content: m.content,
                        timestamp: m.timestamp,
                    }));
                    setMessages(msgs);

                    // 初始化窗口状态，将历史消息添加到窗口
                    let state = createWindowState();
                    for (const msg of msgs) {
                        state = addMessageToWindow(state, msg, windowConfig);
                    }
                    setWindowState(state);
                }

                // 检查并进行 AI 自我完善（每日更新）
                if (!isInOnboarding) {
                    try {
                        const updateResult = await performDailyUpdate();
                        // 每日更新成功时静默处理
                    } catch (updateError) {
                        console.error('[SelfImprovement] 每日更新失败:', updateError);
                    }
                }

                setIsInitialized(true);
                setError(null); // 清除之前的错误
            } catch (err) {
                console.error('[Init] 初始化失败:', err);
                setError(err instanceof Error ? err.message : '初始化失败');
                setIsInitialized(true); // 即使失败也标记为已初始化，显示错误 UI
            }
        };
        init();
    }, [windowConfig]);

    // 加载人格文件内容（带缓存）
    const loadPersonalityFiles = async (): Promise<string> => {
        try {
            const workspaceUri = getWorkspaceUri();

            // 检查各个人格文件是否存在
            const soulUri = getCoreFileUri(PERSONALITY_FILES.SOUL);
            const identityUri = getCoreFileUri(PERSONALITY_FILES.IDENTITY);
            const userUri = getCoreFileUri(PERSONALITY_FILES.USER);
            const agentsUri = getCoreFileUri(PERSONALITY_FILES.AGENTS);

            const [soulExists, identityExists, userExists, agentsExists] = await Promise.all([
                fileExists(soulUri),
                fileExists(identityUri),
                fileExists(userUri),
                fileExists(agentsUri),
            ]);

            // 读取人格文件内容
            const soul = await readFile(soulUri) || '';
            const identity = await readFile(identityUri) || '';
            const user = await readFile(userUri) || '';
            const agents = await readFile(agentsUri) || '';

            // 检查是否需要更新缓存
            // 如果内容变化了，重新缓存
            const contentChanged = !personalityCache ||
                personalityCache.soul !== soul ||
                personalityCache.identity !== identity ||
                personalityCache.user !== user ||
                personalityCache.agents !== agents;

            if (contentChanged) {
                // 构建静态说明（只在首次或内容变化时）
                const staticPrompt = buildStaticPrompt();

                personalityCache = {
                    soul,
                    identity,
                    user,
                    agents,
                    staticPrompt,
                    lastLoaded: Date.now(),
                };
            }

            // 使用缓存拼接提示词
            const systemPrompt = `【人格信息】
${personalityCache!.soul}

${personalityCache!.identity}

${personalityCache!.user}

${personalityCache!.agents}

${personalityCache!.staticPrompt}`;

            return systemPrompt;
        } catch (error) {
            console.error('[Personality] 加载人格文件失败:', error);
            return '';
        }
    };

    // 加载引导策略文件
    const loadOnboardingPrompt = async (): Promise<string> => {
        try {
            // 读取 BOOTSTRAP.md
            const bootstrapUri = `${getWorkspaceUri()}BOOTSTRAP.md`;
            const content = await readFile(bootstrapUri);

            if (content) {
                // 替换占位符
                return content.replace('{workspace_uri}', getWorkspaceUri());
            }
            return '';
        } catch (error) {
            console.error('Failed to load bootstrap prompt:', error);
            return '';
        }
    };

    // 发送消息
    const sendMessage = async (text: string) => {
        if (isLoading || !config?.apiKey) return;

        const userMessage: Message = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            role: "user",
            content: text,
            timestamp: new Date(),
        };

        latestMessageIdRef.current = userMessage.id;
        setMessages(prev => [...prev, userMessage]);

        // 更新滑动窗口（用户消息）
        const newWindowState = addMessageToWindow(windowState, userMessage, windowConfig);
        setWindowState(newWindowState);

        // 检查是否需要生成摘要（归档消息达到10条时）
        const archivedMsgs = getArchivedMessages(newWindowState);
        if (shouldGenerateSummary(newWindowState, 10) && config) {
            try {
                const summaryResult = await generateSummarySimple(config, archivedMsgs);
                if (summaryResult.summary) {
                    setCurrentSummary(summaryResult.summary);
                    // 将窗口消息归档，保留摘要
                    setWindowState(archiveWindowMessages(newWindowState));
                }
            } catch (summaryError) {
                console.error('[Summarizer] 摘要生成失败:', summaryError);
            }
        }

        // 持久化保存用户消息
        await addMessage(createStoredMessage(userMessage, MAIN_CONVERSATION_ID));

        // 异步分析用户情绪（不阻塞聊天流程）
        analyzeAndSaveEmotion(text, MAIN_CONVERSATION_ID, userMessage.id).catch(err => {
            console.error('[Emotion] 情绪分析失败:', err);
        });

        setInput("");
        setIsLoading(true);

        // 添加一个空的助手消息占位
        const assistantMessageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        let aiResponseContent = "";

        latestMessageIdRef.current = assistantMessageId;
        setMessages(prev => [...prev, {
            id: assistantMessageId,
            role: "ai",
            content: "",
            timestamp: new Date(),
        }]);

        try {
            // 构建消息列表
            let allMessages: { role: string; content: string }[];
            let systemPrompt = '';

            // 使用滑动窗口中的消息
            const windowMessages = formatMessagesForAI(windowState.messages);

            // 如果有摘要，添加到消息列表中
            const summaryMessage = currentSummary
                ? { role: 'system' as const, content: `【之前对话的摘要】\n${currentSummary}\n\n【以上是之前对话的摘要，以下是最近的消息】` }
                : null;

            if (isInOnboarding) {
                // 引导模式：加载 onboarding.md 作为引导策略
                systemPrompt = await loadOnboardingPrompt();
                allMessages = [
                    { role: "system", content: systemPrompt },
                    ...(summaryMessage ? [summaryMessage] : []),
                    ...windowMessages,
                    { role: "user", content: text },
                ];
            } else {
                // 普通模式：加载人格文件
                systemPrompt = await loadPersonalityFiles();
                allMessages = [
                    { role: "system", content: systemPrompt },
                    ...(summaryMessage ? [summaryMessage] : []),
                    ...windowMessages,
                    { role: "user", content: text },
                ];
            }

            // 所有模型都使用工具调用，但不强制
            // 让模型根据 system prompt 中的指示自主决定是否使用工具
            let aiReasoning = '';
            for await (const chunk of sendMessageStreamWithTools(config, allMessages, undefined, 10, (reasoning) => {
                aiReasoning = reasoning;
                // 实时更新消息的推理内容
                setMessages(prev => prev.map(m =>
                    m.id === assistantMessageId
                        ? { ...m, reasoning: reasoning }
                        : m
                ));
            })) {
                aiResponseContent += chunk;
                setMessages(prev => prev.map(m =>
                    m.id === assistantMessageId
                        ? { ...m, content: aiResponseContent }
                        : m
                ));
            }

            // 持久化保存AI消息 - 过滤思考标签
            const cleaned = aiResponseContent.replace(/<thinking>[\s\S]*?<\/thinking>/g, '').replace(/<thinking>[\s\S]*$/g, '').trim();
            const aiMessage: Message = {
                id: assistantMessageId,
                role: "ai",
                content: cleaned,
                reasoning: aiReasoning || undefined,
                timestamp: new Date(),
            };
            await addMessage(createStoredMessage(aiMessage, MAIN_CONVERSATION_ID));

            // 更新滑动窗口（AI回复）
            setWindowState(prev => addMessageToWindow(prev, aiMessage, windowConfig));

            // 检查是否是引导完成
            if (isInOnboarding && aiResponseContent.includes("__ONBOARDING_COMPLETE__")) {
                await completeOnboarding(aiResponseContent);
            }

            // 对话完成后处理记忆触发（非引导模式）
            if (!isInOnboarding && config) {
                try {
                    const memoryResult = await processMemoryTrigger(
                        triggerType,
                        config,
                        text,
                        aiResponseContent
                    );

                    if (memoryResult.triggered) {
                        // 记忆处理已触发，静默处理
                    }

                    // AI 里程碑判断（记忆触发后才判断，避免每次都调用AI）
                    if (memoryResult.triggered && memoryResult.memories.length > 0) {
                        try {
                            // 检查是否已存在相似里程碑
                            const hasSimilar = await hasSimilarMilestone(
                                memoryResult.memories[0].content.substring(0, 20),
                                7
                            );

                            if (!hasSimilar) {
                                const milestone = await createMilestoneFromAI(
                                    config,
                                    text,
                                    aiResponseContent
                                );

                                if (milestone) {
                                    // 里程碑已创建
                                }
                            }
                        } catch (milestoneError) {
                            console.error('[Milestone] 里程碑创建失败:', milestoneError);
                        }
                    }

                    // AI 自我完善 - 重要信息检测和触发式更新
                    if (!isInOnboarding) {
                        try {
                            const improvementResult = await processImportantInfoInConversation(
                                text,
                                aiResponseContent
                            );

                            if (improvementResult.detected && improvementResult.updated) {
                                // 触发式更新已完成
                            }
                        } catch (improvementError) {
                            console.error('[SelfImprovement] 触发式更新失败:', improvementError);
                        }
                    }

                    // 遗忘检查 - 每隔一定轮数检查是否需要遗忘
                    if (shouldTriggerForgettingCheck()) {
                        try {
                            const allMemories = await getAllMemories();
                            if (allMemories.length > 0) {
                                const forgettingResult = await processForgetting(allMemories, config);
                            }
                        } catch (forgettingError) {
                            console.error('[Forgetting] 遗忘检查失败:', forgettingError);
                        }
                    }

                    // 动态人格维度更新 - 分析用户风格偏好
                    if (!isInOnboarding) {
                        try {
                            const personalityResult = await updatePersonalityDimensions(
                                text,
                                aiResponseContent
                            );

                            if (personalityResult.updated) {
                                console.log('[Personality] 用户风格已更新:', personalityResult.changes);
                            }
                        } catch (personalityError) {
                            console.error('[Personality] 人格维度更新失败:', personalityError);
                        }
                    }

                    // 检查是否需要压缩上下文
                    const archived = getArchivedMessages(windowState);
                    if (shouldGenerateSummary(windowState, 10) && config) {
                        try {
                            const summaryResult = await generateSummarySimple(config, archived);
                            if (summaryResult.summary) {
                                // 压缩窗口，保存摘要
                                setWindowState(prev => compressArchive(prev, summaryResult.summary));
                            }
                        } catch (summaryError) {
                            console.error('[Window] 摘要生成失败:', summaryError);
                            // 摘要失败时强制归档
                            setWindowState(prev => archiveWindowMessages(prev));
                        }
                    }
                } catch (memoryError) {
                    console.error('[Memory] 记忆处理失败:', memoryError);
                }
            }
        } catch (error) {
            console.error("Stream error:", error);
            const errorMessage = error instanceof Error ? error.message : '发送消息失败，请重试';
            setMessageError(errorMessage);
            setMessages(prev => prev.map(m =>
                m.id === assistantMessageId
                    ? { ...m, content: `抱歉，发生错误: ${errorMessage}` }
                    : m
            ));
        } finally {
            setIsLoading(false);
            setMessageError(null); // 清除错误状态

            // 对话完成后增加计数并检查是否需要自我反省
            if (!isInOnboarding && config) {
                try {
                    await incrementConversationCount();
                    const shouldReflect = await shouldPerformSelfReflection();
                    if (shouldReflect) {
                        const reflectResult = await performSelfReflection(config);
                    }
                } catch (reflectionError) {
                    console.error('[SelfReflection] 自我反省失败:', reflectionError);
                }
            }

            // 刷新 AI 身份信息（可能 AI 已通过工具调用修改了 IDENTITY.md）
            if (!isInOnboarding) {
                try {
                    const identity = await getAIIdentity();
                    setAiName(identity.aiName);
                    setAvatarUrl(identity.avatar);
                } catch {
                    // 忽略身份信息刷新失败
                }
            }
        }
    };

    // 完成引导
    const completeOnboarding = async (aiResponse: string) => {
        // 从 AI 回复中解析结构化数据（用于记录，但不用于生成文件）
        let parsedData: Partial<OnboardingData> = {};

        try {
            // 查找 JSON 数据（格式：__ONBOARDING_COMPLETE__ 后的 JSON）
            const jsonMatch = aiResponse.match(/__ONBOARDING_COMPLETE__\s*([\s\S]*?)$/);
            if (jsonMatch && jsonMatch[1]) {
                const jsonStr = jsonMatch[1].trim();
                // 尝试解析 JSON
                try {
                    parsedData = JSON.parse(jsonStr);
                } catch {
                    // 如果 JSON 解析失败，尝试提取关键字段
                    const userNameMatch = jsonStr.match(/"userName"\s*:\s*"([^"]+)"/);
                    const aiNameMatch = jsonStr.match(/"aiName"\s*:\s*"([^"]+)"/);
                    const personalityMatch = jsonStr.match(/"personality"\s*:\s*"([^"]+)"/);
                    const relationshipMatch = jsonStr.match(/"relationship"\s*:\s*"([^"]+)"/);

                    if (userNameMatch) parsedData.userName = userNameMatch[1];
                    if (aiNameMatch) parsedData.aiName = aiNameMatch[1];
                    if (personalityMatch) parsedData.personality = personalityMatch[1];
                    if (relationshipMatch) parsedData.relationship = relationshipMatch[1] as RelationshipType;
                }
            }
        } catch (error) {
            console.error('[Onboarding] 解析用户数据失败:', error);
        }

        // 保存引导数据（可选，用于后续参考）
        const newData: OnboardingData = {
            userName: parsedData.userName || '朋友',
            aiName: parsedData.aiName || '小助手',
            personality: parsedData.personality || '温柔善良',
            relationship: parsedData.relationship || 'friend',
        };

        await saveOnboardingData(newData);

        // 生成并写入人格文件
        try {
            const now = new Date().toISOString();

            // 创建人格配置
            const personalityConfig: PersonalityConfig = {
                basicInfo: {
                    aiName: newData.aiName,
                    gender: 'female', // 默认值
                    personality: newData.personality,
                },
                backgroundStory: {
                    origin: '在数字世界中诞生',
                    experience: '第一次与用户相遇',
                    goal: '陪伴用户，成为最好的伙伴',
                },
                relationshipDefinition: {
                    relationshipType: newData.relationship as 'friend' | 'companion' | 'mentor' | 'partner' | 'lover',
                    interactionStyle: 'warm',
                    interactionDescription: '温暖陪伴',
                },
                createdAt: now,
            };

            // 生成各个人格文件内容
            const soulContent = generateSoulMd(personalityConfig);
            const identityContent = generateIdentityMd(personalityConfig);
            const userContent = generateUserMd();
            const agentsContent = generateAgentsMd(personalityConfig);

            // 写入人格文件
            const soulUri = getCoreFileUri('SOUL.md');
            const identityUri = getCoreFileUri('IDENTITY.md');
            const userUri = getCoreFileUri('USER.md');
            const agentsUri = getCoreFileUri('AGENTS.md');

            const results = await Promise.all([
                writeWorkspaceFile(soulUri, soulContent),
                writeWorkspaceFile(identityUri, identityContent),
                writeWorkspaceFile(userUri, userContent),
                writeWorkspaceFile(agentsUri, agentsContent),
            ]);

            // 验证文件是否正确写入
            const [soulWritten, identityWritten, userWritten, agentsWritten] = await Promise.all([
                readFile(soulUri),
                readFile(identityUri),
                readFile(userUri),
                readFile(agentsUri),
            ]);
        } catch (fileError) {
            console.error('[Onboarding] 生成人格文件失败:', fileError);
        }

        // 删除 BOOTSTRAP.md 文件，引导完成
        await deleteBootstrapFile();

        // 重新加载 AI 身份信息（因为 IDENTITY.md 已生成）
        const identity = await getAIIdentity();
        setAiName(identity.aiName);
        setAvatarUrl(identity.avatar);

        // 更新状态
        setIsInOnboarding(false);
        setOnboardingData(newData);
    };

    const handleSend = useCallback((text: string) => {
        setInput("");
        sendMessage(text);
    }, [sendMessage]);

    const renderItem = useCallback(({ item, index }: { item: Message; index: number }) => {
        const isNew = index === messages.length - 1 || item.id === latestMessageIdRef.current;
        return <MessageBubble message={item} showAvatar={item.role === 'ai'} isNew={isNew} avatarUrl={avatarUrl} />;
    }, [messages.length, avatarUrl]);

    const keyExtractor = useCallback((item: Message) => item.id, []);

    // 消息之间的分隔组件
    const ItemSeparator = useCallback(() => <View className="h-2" />, []);

    return (
        <>
            <TopBar
                title={isInOnboarding ? '初次见面' : aiName}
                showBack
                onBack={() => router.back()}
                rightElement={
                    <Button
                        variant="ghost"
                        size="icon"
                        onPress={() => router.push('/(stack)/message-search' as any)}
                        accessibilityLabel="搜索消息"
                        accessibilityRole="button"
                    >
                        <Icon as={Search} size={22} />
                    </Button>
                }
            />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1 bg-background"
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderItem}
                    keyExtractor={keyExtractor}
                    ItemSeparatorComponent={ItemSeparator}
                    contentContainerStyle={{ padding: 16 }}
                    ListEmptyComponent={
                        error ? (
                            <View className="flex-1 items-center justify-center mt-20 px-4">
                                <Text className="text-destructive text-center mb-4">
                                    {error}
                                </Text>
                                <Pressable
                                    onPress={() => {
                                        setError(null);
                                        setIsInitialized(false);
                                        // 重新触发初始化
                                        window.location.reload();
                                    }}
                                    className="px-4 py-2 bg-primary rounded-md"
                                >
                                    <Text className="text-primary-foreground">重试</Text>
                                </Pressable>
                            </View>
                        ) : !isInitialized ? (
                            <View className="flex-1 items-center justify-center mt-20">
                                <Text className="text-muted-foreground text-center">
                                    加载配置中...
                                </Text>
                            </View>
                        ) : !config?.apiKey ? (
                            <View className="flex-1 items-center justify-center mt-20">
                                <Text className="text-muted-foreground text-center">
                                    请先在设置中配置 API Key
                                </Text>
                            </View>
                        ) : isInOnboarding ? (
                            <View className="flex-1 items-center justify-center mt-20">
                                <Text className="text-muted-foreground text-center">
                                    让我们开始了解彼此吧
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-1 items-center justify-center mt-20">
                                <Text className="text-muted-foreground text-center">
                                    开始和AI聊天吧
                                </Text>
                            </View>
                        )
                    }
                />

                <ChatInput
                    onSend={handleSend}
                    disabled={isLoading || !config?.apiKey}
                    input={input}
                    onInputChange={setInput}
                />
                {/* 消息发送错误提示 */}
                {messageError && (
                    <View className="bg-destructive/10 px-4 py-2 mx-4 mb-2 rounded">
                        <Text className="text-destructive text-sm text-center">
                            {messageError}
                        </Text>
                    </View>
                )}
            </KeyboardAvoidingView>
        </>
    );
}
