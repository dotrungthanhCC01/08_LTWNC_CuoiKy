import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import PressScale from './PressScale';
import { COLORS } from '../theme/colors';

interface PrimaryButtonProps {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'dark' | 'light';
  className?: string;
}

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
