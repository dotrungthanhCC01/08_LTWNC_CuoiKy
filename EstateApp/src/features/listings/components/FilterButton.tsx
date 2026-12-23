import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

interface Props {
  onPress: () => void;
  count?: number;
  label?: string;
  size?: 'md' | 'lg';
}

export function FilterButton({ onPress, count = 0, label, size = 'md' }: Props) {
  const shape = label
    ? 'flex-row gap-2 px-4 py-2.5'
    : size === 'lg'
      ? 'w-14 h-14'
      : 'w-11 h-11';

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      className={`items-center justify-center rounded-full bg-foreground active:opacity-80 ${shape}`}
    >
      <SlidersHorizontal size={label ? 18 : 20} color={COLORS.background} />
      {label ? (
        <Text className="text-sm text-background font-jakarta-semibold">
          {label}
        </Text>
      ) : null}
      {count > 0 ? (
        <View
          className={`items-center justify-center w-5 h-5 rounded-full bg-card ${
            label ? '' : 'absolute -top-1 -right-1 border border-foreground'
          }`}
        >
          <Text className="text-[10px] text-foreground font-jakarta-bold">
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
