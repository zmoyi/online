import { Stack } from 'expo-router';

export default function StackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="chats" />
      <Stack.Screen name="ai-settings" />
      <Stack.Screen name="ai-core" />
      <Stack.Screen name="ai-core/[id]" />
      <Stack.Screen name="milestone-detail" />
      <Stack.Screen name="milestone-create" />
      <Stack.Screen name="personality-export" />
      <Stack.Screen name="personality-import" />
      <Stack.Screen name="reflection-history" />
      <Stack.Screen name="reflection-detail" />
      <Stack.Screen name="daily-log-detail" />
      <Stack.Screen name="message-search" />
    </Stack>
  );
}
