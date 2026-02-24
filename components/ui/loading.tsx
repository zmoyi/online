import { cn } from '@/lib/utils';
import { View } from 'react-native';

export type LoadingProps = React.ComponentProps<typeof View> & {
  /** Loading 点的大小 */
  size?: 'sm' | 'default' | 'lg';
  /** Loading 点的颜色 */
  color?: 'default' | 'primary' | 'secondary';
  /** 自定义类名 */
  className?: string;
};

const sizeClasses = {
  sm: 'w-1.5 h-1.5',
  default: 'w-2 h-2',
  lg: 'w-3 h-3',
};

const colorClasses = {
  default: 'bg-foreground/40',
  primary: 'bg-primary',
  secondary: 'bg-secondary-foreground',
};

function Loading({
  size = 'default',
  color = 'default',
  className,
  ...props
}: LoadingProps) {
  return (
    <View
      className={cn('flex-row items-center justify-center gap-1.5', className)}
      {...props}
    >
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          className={cn(
            'rounded-full',
            sizeClasses[size],
            colorClasses[color],
            'animate-bounce'
          )}
          style={{
            animationDelay: `${index * 150}ms`,
          }}
        />
      ))}
    </View>
  );
}

export { Loading };
