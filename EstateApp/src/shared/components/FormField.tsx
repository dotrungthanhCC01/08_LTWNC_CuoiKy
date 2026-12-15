import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Animated, {
  FadeIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LucideIcon } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

type FormFieldProps = TextInputProps & {
  label: string;
  // Icon bên trái, không bắt buộc (form đăng nhập/đăng ký theo mẫu không có icon)
  icon?: LucideIcon;
  right?: React.ReactNode;
  error?: string;
};

// Ô nhập: viền chuyển màu mượt khi focus, viền đỏ + dòng báo lỗi khi có error
const FormField = ({
  label,
  icon: Icon,
  right,
  error,
  ...inputProps
}: FormFieldProps) => {
  const [focused, setFocused] = useState(false);
  const progress = useSharedValue(0);
  const borderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      ['#FFFFFF', COLORS.dark],
    ),
  }));

  const setFocus = (value: boolean) => {
    setFocused(value);
    progress.value = withTiming(value ? 1 : 0, { duration: 250 });
  };

  return (
    <View className="gap-2">
      <Text className="ml-1 text-[15px] text-foreground font-jakarta-medium">
        {label}
      </Text>
      <Animated.View
        style={[styles.field, borderStyle, error ? styles.fieldError : null]}
      >
        {Icon ? (
          <Icon
            size={18}
            color={
              error ? COLORS.error : focused ? COLORS.dark : COLORS.iconIdle
            }
          />
        ) : null}
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          className="flex-1 py-4 text-base text-foreground font-jakarta"
          {...inputProps}
        />
        {right}
      </Animated.View>
      {error ? (
        <Animated.Text
          entering={FadeIn.duration(200)}
          className="ml-4 text-xs text-destructive font-jakarta-medium"
        >
          {error}
        </Animated.Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 999,
  },
  fieldError: {
    borderColor: COLORS.error,
  },
});

export default FormField;
