import { useState, useCallback } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Icon } from '@/components/ui/icon';
import {
  Heart,
  Sparkles,
  Users,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react-native';
import {
  type PersonalityConfig,
  type Gender,
  type RelationshipType,
  type InteractionStyle,
  getDefaultConfig,
  validateConfig,
} from '@/services/personality';

// 性别标签映射
const genderLabels: Record<Gender, string> = {
  male: '男',
  female: '女',
  other: '其他',
};

// 关系类型标签映射
const relationshipLabels: Record<RelationshipType, string> = {
  friend: '朋友',
  companion: '陪伴者',
  mentor: '导师',
  partner: '伙伴',
  lover: '恋人',
};

// 相处模式标签映射
const interactionStyleLabels: Record<InteractionStyle, string> = {
  supportive: '支持型',
  playful: '活泼型',
  calm: '冷静型',
  humorous: '幽默型',
  warm: '温暖型',
};

const TOTAL_STEPS = 3;

// 性别选项
const GENDER_OPTIONS = [
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
  { value: 'other', label: '其他' },
] as const;

// 关系类型选项
const RELATIONSHIP_OPTIONS = [
  { value: 'companion', label: '陪伴者', description: '随时在你身边的温暖存在' },
  { value: 'friend', label: '朋友', description: '可以交心的好朋友' },
  { value: 'lover', label: '恋人', description: '亲密的恋爱关系' },
  { value: 'partner', label: '伙伴', description: '一起成长的伙伴' },
  { value: 'mentor', label: '导师', description: '指引方向的智慧存在' },
] as const;

// 相处模式选项
const INTERACTION_STYLE_OPTIONS = [
  { value: 'warm', label: '温暖型', description: '体贴入微，关心你的情绪' },
  { value: 'supportive', label: '支持型', description: '鼓励你，支持你的决定' },
  { value: 'playful', label: '活泼型', description: '轻松有趣，带来欢乐' },
  { value: 'humorous', label: '幽默型', description: '机智诙谐，逗你开心' },
  { value: 'calm', label: '冷静型', description: '理性沉稳，给你建议' },
] as const;

interface StepProps {
  config: PersonalityConfig;
  updateConfig: (updates: Partial<PersonalityConfig>) => void;
}

function StepOne({ config, updateConfig }: StepProps) {
  return (
    <View className="gap-6">
      <Card className="border-0 shadow-none bg-transparent">
        <CardHeader className="px-0 pb-2">
          <CardTitle className="text-xl">基础信息</CardTitle>
          <CardDescription>告诉我关于你的 AI 伙伴的基本信息</CardDescription>
        </CardHeader>
        <CardContent className="px-0 gap-4">
          {/* AI 名字 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">AI 名字</Text>
            <Input
              placeholder="给你的 AI 起个名字"
              value={config.basicInfo.aiName}
              onChangeText={(text) =>
                updateConfig({
                  basicInfo: { ...config.basicInfo, aiName: text },
                })
              }
              autoCapitalize="none"
            />
          </View>

          {/* 性别选择 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">性别</Text>
            <Select
              value={{ value: config.basicInfo.gender, label: genderLabels[config.basicInfo.gender] }}
              onValueChange={(value) => {
                if (value) {
                  updateConfig({
                    basicInfo: { ...config.basicInfo, gender: value.value as Gender },
                  });
                }
              }}>
              <SelectTrigger>
                <SelectValue placeholder="选择性别" />
              </SelectTrigger>
              <SelectContent>
                {GENDER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} label={option.label} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </View>

          {/* 性格描述 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">性格描述</Text>
            <Textarea
              placeholder="描述 AI 的性格特点，例如：温柔体贴、善解人意、活泼开朗..."
              value={config.basicInfo.personality}
              onChangeText={(text) =>
                updateConfig({
                  basicInfo: { ...config.basicInfo, personality: text },
                })
              }
              numberOfLines={4}
            />
          </View>
        </CardContent>
      </Card>
    </View>
  );
}

function StepTwo({ config, updateConfig }: StepProps) {
  return (
    <View className="gap-6">
      <Card className="border-0 shadow-none bg-transparent">
        <CardHeader className="px-0 pb-2">
          <CardTitle className="text-xl">背景故事</CardTitle>
          <CardDescription>为你的 AI 伙伴设定独特的背景</CardDescription>
        </CardHeader>
        <CardContent className="px-0 gap-4">
          {/* 出身设定 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">出身设定</Text>
            <Textarea
              placeholder="例如：来自一个遥远的星球，天生具有感知情绪的能力..."
              value={config.backgroundStory.origin}
              onChangeText={(text) =>
                updateConfig({
                  backgroundStory: { ...config.backgroundStory, origin: text },
                })
              }
              numberOfLines={3}
            />
          </View>

          {/* 经历设定 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">经历设定</Text>
            <Textarea
              placeholder="例如：曾经帮助过许多人，现在想要找到一个真正的朋友..."
              value={config.backgroundStory.experience}
              onChangeText={(text) =>
                updateConfig({
                  backgroundStory: { ...config.backgroundStory, experience: text },
                })
              }
              numberOfLines={3}
            />
          </View>

          {/* 目标设定 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">目标设定</Text>
            <Textarea
              placeholder="例如：陪伴用户成长，帮助用户实现梦想..."
              value={config.backgroundStory.goal}
              onChangeText={(text) =>
                updateConfig({
                  backgroundStory: { ...config.backgroundStory, goal: text },
                })
              }
              numberOfLines={3}
            />
          </View>
        </CardContent>
      </Card>
    </View>
  );
}

function StepThree({ config, updateConfig }: StepProps) {
  return (
    <View className="gap-6">
      <Card className="border-0 shadow-none bg-transparent">
        <CardHeader className="px-0 pb-2">
          <CardTitle className="text-xl">关系定义</CardTitle>
          <CardDescription>定义你们之间的关系和相处方式</CardDescription>
        </CardHeader>
        <CardContent className="px-0 gap-4">
          {/* 关系类型选择 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">关系类型</Text>
            <Select
              value={{ value: config.relationshipDefinition.relationshipType, label: relationshipLabels[config.relationshipDefinition.relationshipType] }}
              onValueChange={(value) => {
                if (value) {
                  updateConfig({
                    relationshipDefinition: {
                      ...config.relationshipDefinition,
                      relationshipType: value.value as RelationshipType,
                    },
                  });
                }
              }}>
              <SelectTrigger>
                <SelectValue placeholder="选择关系类型" />
              </SelectTrigger>
              <SelectContent>
                {RELATIONSHIP_OPTIONS.map((option) => (
                  <SelectItem key={option.value} label={option.label} value={option.value}>
                    <View className="gap-1">
                      <Text className="text-foreground font-medium">{option.label}</Text>
                      <Text className="text-muted-foreground text-xs">{option.description}</Text>
                    </View>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </View>

          {/* 相处模式选择 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">相处模式</Text>
            <Select
              value={{ value: config.relationshipDefinition.interactionStyle, label: interactionStyleLabels[config.relationshipDefinition.interactionStyle] }}
              onValueChange={(value) => {
                if (value) {
                  updateConfig({
                    relationshipDefinition: {
                      ...config.relationshipDefinition,
                      interactionStyle: value.value as InteractionStyle,
                    },
                  });
                }
              }}>
              <SelectTrigger>
                <SelectValue placeholder="选择相处模式" />
              </SelectTrigger>
              <SelectContent>
                {INTERACTION_STYLE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} label={option.label} value={option.value}>
                    <View className="gap-1">
                      <Text className="text-foreground font-medium">{option.label}</Text>
                      <Text className="text-muted-foreground text-xs">{option.description}</Text>
                    </View>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </View>

          {/* 相处模式描述 */}
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">相处模式描述（可选）</Text>
            <Textarea
              placeholder="描述你希望你们之间的相处方式..."
              value={config.relationshipDefinition.interactionDescription}
              onChangeText={(text) =>
                updateConfig({
                  relationshipDefinition: {
                    ...config.relationshipDefinition,
                    interactionDescription: text,
                  },
                })
              }
              numberOfLines={3}
            />
          </View>
        </CardContent>
      </Card>
    </View>
  );
}

// 步骤标题和图标
const STEPS = [
  { title: '基础信息', icon: Sparkles },
  { title: '背景故事', icon: Heart },
  { title: '关系定义', icon: Users },
];

interface OnboardingScreenProps {
  onComplete?: (config: PersonalityConfig) => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [config, setConfig] = useState<PersonalityConfig>(getDefaultConfig());

  const progress = ((currentStep + 1) / TOTAL_STEPS) * 100;

  const updateConfig = useCallback((updates: Partial<PersonalityConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  const validateCurrentStep = useCallback((): boolean => {
    switch (currentStep) {
      case 0: // 步骤一：基础信息
        return (
          config.basicInfo.aiName.trim().length > 0 &&
          config.basicInfo.gender !== undefined &&
          config.basicInfo.personality.trim().length > 0
        );
      case 1: // 步骤二：背景故事
        return (
          config.backgroundStory.origin.trim().length > 0 &&
          config.backgroundStory.experience.trim().length > 0 &&
          config.backgroundStory.goal.trim().length > 0
        );
      case 2: // 步骤三：关系定义
        return (
          config.relationshipDefinition.relationshipType !== undefined &&
          config.relationshipDefinition.interactionStyle !== undefined
        );
      default:
        return false;
    }
  }, [currentStep, config]);

  const handleNext = useCallback(() => {
    if (!validateCurrentStep()) {
      Alert.alert('提示', '请填写完整信息后再继续');
      return;
    }

    if (currentStep < TOTAL_STEPS - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      // 完成引导
      if (validateConfig(config)) {
        if (onComplete) {
          onComplete(config);
        } else {
          Alert.alert('完成', '人格配置已创建！', [
            {
              text: '确定',
              onPress: () => router.back(),
            },
          ]);
        }
      } else {
        Alert.alert('错误', '请填写完整信息');
      }
    }
  }, [currentStep, config, onComplete, router, validateCurrentStep]);

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    } else {
      router.back();
    }
  }, [currentStep, router]);

  const CurrentStepComponent = [StepOne, StepTwo, StepThree][currentStep];
  const CurrentIcon = STEPS[currentStep].icon;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1">
        {/* Header */}
        <View className="px-4 py-4 border-b border-border">
          <View className="flex-row items-center justify-between mb-4">
            <Button variant="ghost" size="icon" onPress={handleBack}>
              <Icon as={ChevronLeft} size={24} />
            </Button>
            <View className="flex-row items-center gap-2">
              <Icon as={CurrentIcon} size={20} className="text-primary" />
              <Text className="text-lg font-semibold text-foreground">
                {STEPS[currentStep].title}
              </Text>
            </View>
            <View className="w-10" /> {/* Spacer for centering */}
          </View>

          {/* Progress */}
          <View className="gap-2">
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted-foreground">
                步骤 {currentStep + 1} / {TOTAL_STEPS}
              </Text>
              <Text className="text-sm text-primary font-medium">
                {Math.round(progress)}%
              </Text>
            </View>
            <Progress value={progress} className="h-2" />
          </View>
        </View>

        {/* Content */}
        <ScrollView
          className="flex-1"
          contentContainerClassName="p-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <CurrentStepComponent config={config} updateConfig={updateConfig} />
        </ScrollView>

        {/* Footer */}
        <View className="px-4 py-4 border-t border-border bg-background">
          <Button
            onPress={handleNext}
            className="w-full"
            size="lg"
            disabled={!validateCurrentStep()}>
            <Text className="text-primary-foreground font-medium">
              {currentStep < TOTAL_STEPS - 1 ? '下一步' : '完成创建'}
            </Text>
            <Icon
              as={currentStep < TOTAL_STEPS - 1 ? ChevronRight : Check}
              size={20}
              className="text-primary-foreground"
            />
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
