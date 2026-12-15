import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import PressScale from './PressScale';
import { COLORS } from '../theme/colors';

interface PrimaryButtonProps {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  // dark: nút đen chính (Đăng nhập, Lưu...) | light: nút trắng viền xám (hành động phụ)
  variant?: 'dark' | 'light';
  className?: string;
}

// Nút "viên thuốc" bo tròn hết cỡ như nút Đăng nhập — dùng cho mọi form trong app
const PrimaryButton = ({
  title,
  onPress,
  loading,
  disabled,
  variant = 'dark',
  className = '',
}: PrimaryButtonProps) => {
  const isDark = variant === 'dark';
  return (
    <PressScale
      onPress={onPress}
      // Đang loading thì khoá nút, tránh bấm 2 lần gửi 2 request
      disabled={disabled || loading}
      className={`flex-row items-center justify-center gap-2 py-4 rounded-full ${
        isDark ? 'bg-foreground' : 'bg-card border border-border'
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isDark ? COLORS.background : COLORS.foreground}
        />
      ) : null}
      <Text
        className={`text-lg font-jakarta-medium ${
          isDark ? 'text-primary-foreground' : 'text-foreground'
        }`}
      >
        {title}
      </Text>
    </PressScale>
  );
};

export default PrimaryButton;
