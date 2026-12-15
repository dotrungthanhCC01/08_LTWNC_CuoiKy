import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { CircleAlert, Inbox, LucideIcon } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import PrimaryButton from './PrimaryButton';

// 3 trạng thái mọi màn gọi API đều phải có: đang tải / lỗi / không có dữ liệu.
// Dùng chung để cả nhóm hiển thị giống nhau.

export const LoadingView = ({ text = 'Đang tải...' }: { text?: string }) => (
  <View className="items-center justify-center flex-1 gap-3 py-16">
    <ActivityIndicator size="large" color={COLORS.dark} />
    <Text className="text-sm text-muted-foreground font-jakarta">{text}</Text>
  </View>
);

interface ErrorViewProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorView = ({
  message = 'Không tải được dữ liệu. Kiểm tra kết nối mạng và thử lại.',
  onRetry,
}: ErrorViewProps) => (
  <View className="items-center justify-center flex-1 gap-3 px-10 py-16">
    <View className="items-center justify-center w-16 h-16 bg-red-50 rounded-2xl">
      <CircleAlert size={30} color={COLORS.error} />
    </View>
    <Text className="text-sm leading-5 text-center text-muted-foreground font-jakarta">
      {message}
    </Text>
    {onRetry ? (
      <PrimaryButton title="Thử lại" onPress={onRetry} className="px-10" />
    ) : null}
  </View>
);

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState = ({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) => (
  <View className="items-center justify-center flex-1 gap-3 px-10 py-16">
    <View className="items-center justify-center w-16 h-16 bg-white rounded-2xl">
      <Icon size={30} color={COLORS.dark} />
    </View>
    <Text className="text-lg text-center text-foreground font-jakarta-semibold">
      {title}
    </Text>
    {description ? (
      <Text className="text-sm leading-5 text-center text-muted-foreground font-jakarta">
        {description}
      </Text>
    ) : null}
    {actionLabel && onAction ? (
      <PrimaryButton title={actionLabel} onPress={onAction} className="px-10" />
    ) : null}
  </View>
);
