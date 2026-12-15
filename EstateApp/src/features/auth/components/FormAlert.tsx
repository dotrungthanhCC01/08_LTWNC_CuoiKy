import React from 'react';
import { Text } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

interface FormAlertProps {
  message?: string | null;
  tone?: 'error' | 'success';
}

// Khung báo lỗi / báo thành công chung của form (lỗi từ BE, mất mạng...)
const FormAlert = ({ message, tone = 'error' }: FormAlertProps) => {
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut}>
      <Text
        className={`px-4 py-3 text-sm rounded-2xl font-jakarta-medium ${
          isError
            ? 'bg-destructive/10 text-destructive'
            : 'bg-secondary text-foreground'
        }`}
      >
        {message}
      </Text>
    </Animated.View>
  );
};

export default FormAlert;
