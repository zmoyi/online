import { View, Pressable, Text, TextInput, Switch } from 'react-native';

// ============================================================================
// 基础组件类型
// ============================================================================

/** 所有 UI 组件的共有属性 */
export interface UIComponentProps {
  /** 自定义类名 */
  className?: string;
  /** 测试 ID */
  testID?: string;
}

// ============================================================================
// Button 组件类型
// ============================================================================

export type ButtonVariant =
  | 'default'
  | 'destructive'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'link';

export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export interface ButtonProps
  extends React.ComponentProps<typeof Pressable>,
    UIComponentProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  children?: React.ReactNode;
}

// ============================================================================
// Text 组件类型
// ============================================================================

export type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'strong'
  | 'em'
  | 'code'
  | 'lead'
  | 'small'
  | 'muted';

export interface TextProps extends React.ComponentProps<typeof Text>, UIComponentProps {
  variant?: TextVariant;
  children?: React.ReactNode;
}

// ============================================================================
// Input 组件类型
// ============================================================================

export interface InputProps
  extends React.ComponentProps<typeof TextInput>,
    UIComponentProps {
  /** 输入框变体 */
  variant?: 'default' | 'error';
  /** 是否显示加载状态 */
  loading?: boolean;
}

// ============================================================================
// Switch 组件类型
// ============================================================================

export interface SwitchProps
  extends React.ComponentProps<typeof Switch>,
    UIComponentProps {
  /** 开关状态变化回调 */
  onCheckedChange?: (checked: boolean) => void;
}

// ============================================================================
// Card 组件类型
// ============================================================================

export interface CardProps extends React.ComponentProps<typeof View>, UIComponentProps {}

export interface CardHeaderProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {}

export interface CardContentProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {}

export interface CardFooterProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {}

// ============================================================================
// Avatar 组件类型
// ============================================================================

export interface AvatarProps extends React.ComponentProps<typeof View>, UIComponentProps {
  /** 图片地址 */
  src?: string;
  /** 替代文本 */
  alt?: string;
  /** 头像大小 */
  size?: 'sm' | 'default' | 'lg' | 'xl';
}

export interface AvatarImageProps extends UIComponentProps {
  src?: string;
  alt?: string;
}

export interface AvatarFallbackProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {
  children?: React.ReactNode;
}

// ============================================================================
// Badge 组件类型
// ============================================================================

export type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline';

export interface BadgeProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {
  variant?: BadgeVariant;
  children?: React.ReactNode;
}

// ============================================================================
// Progress 组件类型
// ============================================================================

export interface ProgressProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {
  /** 当前进度值 (0-100) */
  value?: number;
  /** 最大值 */
  max?: number;
}

// ============================================================================
// Skeleton 组件类型
// ============================================================================

export interface SkeletonProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {}

// ============================================================================
// Separator 组件类型
// ============================================================================

export interface SeparatorProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {
  /** 分隔线方向 */
  orientation?: 'horizontal' | 'vertical';
}

// ============================================================================
// Loading 组件类型
// ============================================================================

export type LoadingSize = 'sm' | 'default' | 'lg';
export type LoadingColor = 'default' | 'primary' | 'secondary';

// ============================================================================
// LoadingSpinner 组件类型
// ============================================================================

export type LoadingSpinnerSize = 'sm' | 'default' | 'lg' | 'xl';
export type LoadingSpinnerColor = 'default' | 'primary' | 'secondary' | 'destructive';

// ============================================================================
// LoadingOverlay 组件类型
// ============================================================================

export interface LoadingOverlayProps extends UIComponentProps {
  message?: string;
  translucent?: boolean;
}

// ============================================================================
// ErrorBoundary 组件类型
// ============================================================================

export interface ErrorBoundaryProps extends UIComponentProps {
  children?: React.ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  fallback?: React.ReactNode;
  showDetails?: boolean;
}

// ============================================================================
// TopBar 组件类型
// ============================================================================

export interface TopBarProps extends UIComponentProps {
  /** 标题文本 */
  title?: string;
  /** 是否显示返回按钮 */
  showBack?: boolean;
  /** 返回按钮点击事件 */
  onBack?: () => void;
  /** 是否显示主题切换按钮 */
  showThemeToggle?: boolean;
  /** 右侧自定义元素 */
  rightElement?: React.ReactNode;
  /** 左侧自定义元素 */
  leftElement?: React.ReactNode;
}

// ============================================================================
// Icon 组件类型
// ============================================================================

export interface IconProps extends UIComponentProps {
  /** 图标名称 */
  name: string;
  /** 图标大小 */
  size?: number;
  /** 图标颜色 */
  color?: string;
}

// ============================================================================
// Alert 组件类型
// ============================================================================

export type AlertVariant = 'default' | 'success' | 'warning' | 'error';

export interface AlertProps extends UIComponentProps {
  variant?: AlertVariant;
  title?: string;
  children?: React.ReactNode;
}

// ============================================================================
// Label 组件类型
// ============================================================================

export interface LabelProps
  extends React.ComponentProps<typeof View>,
    UIComponentProps {
  children?: React.ReactNode;
  htmlFor?: string;
}

// ============================================================================
// Textarea 组件类型
// ============================================================================

export interface TextareaProps
  extends React.ComponentProps<typeof TextInput>,
    UIComponentProps {
  /** 输入框变体 */
  variant?: 'default' | 'error';
  /** 是否显示字符计数 */
  showCount?: boolean;
  /** 最大字符数 */
  maxLength?: number;
}
