import { cn } from '@/lib/utils';
import { View } from 'react-native';

export type LoadingSpinnerProps = React.ComponentProps<typeof View> & {
  /** Spinner 大小 */
  size?: 'sm' | 'default' | 'lg' | 'xl';
  /** Spinner 颜色 */
  color?: 'default' | 'primary' | 'secondary' | 'destructive';
  /** 是否使用深色背景 */
  inverted?: boolean;
  /** 自定义类名 */
  className?: string;
};

const sizeClasses = {
  sm: 'w-4 h-4 border',
  default: 'w-6 h-6 border-2',
  lg: 'w-8 h-8 border-2',
  xl: 'w-12 h-12 border-4',
};

const colorClasses = {
  default: 'border-foreground/20 border-t-foreground',
  primary: 'border-primary/20 border-t-primary',
  secondary: 'border-secondary-foreground/20 border-t-secondary-foreground',
  destructive: 'border-destructive/20 border-t-destructive',
};

function LoadingSpinner({
  size = 'default',
  color = 'default',
  inverted = false,
  className,
  ...props
}: LoadingSpinnerProps) {
  return (
    <View
      className={cn(
        'items-center justify-center rounded-full',
        sizeClasses[size],
        colorClasses[color],
        inverted && 'border-transparent',
        className
      )}
      {...props}
    />
  );
}

export { LoadingSpinner };
