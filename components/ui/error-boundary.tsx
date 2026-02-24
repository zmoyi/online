import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button } from './button';
import { Text } from './text';

export type ErrorBoundaryProps = {
  /** 子组件 */
  children: ReactNode;
  /** 错误回调 */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** 自定义错误 UI */
  fallback?: ReactNode;
  /** 是否显示错误详情 */
  showDetails?: boolean;
};

export type ErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
};

class ErrorBoundaryComponent extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <View style={styles.content}>
            <Text className="text-lg font-semibold text-center mb-2">
              出现了一些问题
            </Text>
            <Text className="text-sm text-muted-foreground text-center mb-4">
              应用遇到了意外错误，请尝试重置
            </Text>
            {this.props.showDetails && this.state.error && (
              <View style={styles.errorContainer}>
                <Text className="text-xs text-destructive font-mono">
                  {this.state.error.message}
                </Text>
              </View>
            )}
            <Button onPress={this.handleReset} className="mt-4">
              <Text>重置应用</Text>
            </Button>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  content: {
    alignItems: 'center',
    maxWidth: 320,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 12,
    borderRadius: 8,
    width: '100%',
  },
});

export const ErrorBoundary = React.memo(ErrorBoundaryComponent);
