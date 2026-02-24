import { useState, useEffect, useCallback } from "react";
import { View, FlatList, TextInput, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Text } from "@/components/ui/text";
import { TopBar } from "@/components/ui/TopBar";
import { Icon } from "@/components/ui/icon";
import { Search, X, MessageCircle } from "lucide-react-native";
import { searchMessages, type StoredMessage } from "@/lib/message-store";
import { Message, formatTimestamp } from "@/lib/chat";

// 主对话ID
const MAIN_CONVERSATION_ID = 'main-chat';

export default function MessageSearchScreen() {
    const router = useRouter();

    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<StoredMessage[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    // 搜索消息
    const handleSearch = useCallback(async (keyword: string) => {
        if (!keyword.trim()) {
            setSearchResults([]);
            setHasSearched(false);
            return;
        }

        setIsSearching(true);
        setHasSearched(true);

        try {
            const results = await searchMessages(MAIN_CONVERSATION_ID, keyword.trim(), 50);
            setSearchResults(results);
        } catch (error) {
            console.error('搜索失败:', error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    }, []);

    // 防抖搜索
    useEffect(() => {
        const timer = setTimeout(() => {
            handleSearch(searchQuery);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery, handleSearch]);

    // 清除搜索
    const handleClear = useCallback(() => {
        setSearchQuery("");
        setSearchResults([]);
        setHasSearched(false);
    }, []);

    // 渲染搜索结果项
    const renderItem = useCallback(({ item }: { item: StoredMessage }) => {
        const isUser = item.role === 'user';

        return (
            <Pressable
                className="p-4 bg-card border-b border-border"
                onPress={() => {
                    // 返回聊天页面，并传递消息ID用于定位
                    router.back();
                }}
            >
                <View className="flex-row items-center gap-2 mb-1">
                    <View className={`w-6 h-6 rounded-full items-center justify-center ${isUser ? 'bg-primary' : 'bg-secondary'}`}>
                        <Icon
                            as={MessageCircle}
                            size={14}
                            className={isUser ? 'text-primary-foreground' : 'text-secondary-foreground'}
                        />
                    </View>
                    <Text className="text-xs text-muted-foreground">
                        {isUser ? '我' : 'AI'}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                        {formatTimestamp(item.timestamp)}
                    </Text>
                </View>
                <Text className="text-sm text-foreground" numberOfLines={3}>
                    {item.content}
                </Text>
            </Pressable>
        );
    }, [router]);

    const keyExtractor = useCallback((item: StoredMessage) => item.id, []);

    // 空状态组件
    const renderEmpty = useCallback(() => {
        if (isSearching) {
            return (
                <View className="flex-1 items-center justify-center py-20">
                    <Text className="text-muted-foreground">搜索中...</Text>
                </View>
            );
        }

        if (!hasSearched) {
            return (
                <View className="flex-1 items-center justify-center py-20 px-4">
                    <Icon as={Search} size={48} className="text-muted-foreground mb-4" />
                    <Text className="text-muted-foreground text-center">
                        输入关键词搜索聊天记录
                    </Text>
                </View>
            );
        }

        if (searchResults.length === 0) {
            return (
                <View className="flex-1 items-center justify-center py-20 px-4">
                    <Text className="text-muted-foreground text-center">
                        未找到包含 "{searchQuery}" 的消息
                    </Text>
                </View>
            );
        }

        return null;
    }, [isSearching, hasSearched, searchResults.length, searchQuery]);

    return (
        <>
            <TopBar
                title="搜索消息"
                showBack
                onBack={() => router.back()}
            />
            <View className="flex-1 bg-background">
                {/* 搜索输入框 */}
                <View className="p-4 bg-card border-b border-border">
                    <View className="flex-row items-center gap-2 bg-muted rounded-full px-4">
                        <Icon as={Search} size={20} className="text-muted-foreground" />
                        <TextInput
                            className="flex-1 py-2.5 text-sm text-foreground"
                            placeholder="搜索聊天记录..."
                            placeholderTextColor="hsl(0 0% 63.9%)"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoFocus
                            returnKeyType="search"
                        />
                        {searchQuery.length > 0 && (
                            <Pressable onPress={handleClear} className="p-1">
                                <Icon as={X} size={18} className="text-muted-foreground" />
                            </Pressable>
                        )}
                    </View>
                </View>

                {/* 搜索结果 */}
                <FlatList
                    data={searchResults}
                    renderItem={renderItem}
                    keyExtractor={keyExtractor}
                    contentContainerStyle={searchResults.length === 0 ? { flex: 1 } : undefined}
                    ListEmptyComponent={renderEmpty}
                    ListFooterComponent={
                        searchResults.length > 0 ? (
                            <View className="p-4 items-center">
                                <Text className="text-xs text-muted-foreground">
                                    共找到 {searchResults.length} 条结果
                                </Text>
                            </View>
                        ) : null
                    }
                />
            </View>
        </>
    );
}
