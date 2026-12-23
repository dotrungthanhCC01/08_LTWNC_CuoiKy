import React, { Component, ReactNode } from 'react';
import { View } from 'react-native';
import { ErrorView } from './StateViews';

interface Props {
  children: ReactNode;
}

interface State {
  crashed: boolean;
}

export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    if (__DEV__) console.warn('[crash]', error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <View className="flex-1 bg-background">
        <ErrorView
          message="Đã có lỗi xảy ra. Bấm Thử lại để tải lại màn hình."
          onRetry={() => this.setState({ crashed: false })}
        />
      </View>
    );
  }
}
