import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import PressScale from './PressScale';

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
      className={`flex-row items-center justify-center gap-2 py-3.5 rounded-full ${
        isDark ? 'bg-[#1B181C]' : 'bg-white border border-gray-200'
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={isDark ? 'white' : '#1B181C'} />
      ) : null}
      <Text
        className={`text-base font-jakarta-semibold ${
          isDark ? 'text-white' : 'text-gray-800'
        }`}
      >
        {title}
      </Text>
    </PressScale>
  );
};

export default PrimaryButton;
