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
import { COLORS } from '../../constants/colors';

type FormFieldProps = TextInputProps & {
  label: string;
  icon: LucideIcon;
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
      <Text className="ml-1 text-sm text-gray-700 font-jakarta-medium">
        {label}
      </Text>
      <Animated.View
        style={[styles.field, borderStyle, error ? styles.fieldError : null]}
      >
        <Icon
          size={18}
          color={error ? COLORS.error : focused ? COLORS.dark : COLORS.iconIdle}
        />
        <TextInput
          placeholderTextColor={COLORS.placeholder}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          className="flex-1 py-3.5 text-base text-gray-900 font-jakarta"
          {...inputProps}
        />
        {right}
      </Animated.View>
      {error ? (
        <Animated.Text
          entering={FadeIn.duration(200)}
          className="ml-4 text-xs text-[#E5484D] font-jakarta-medium"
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
