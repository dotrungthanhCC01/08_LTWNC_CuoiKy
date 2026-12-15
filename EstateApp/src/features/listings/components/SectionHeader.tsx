import React from 'react';
import { Pressable, Text, View } from 'react-native';

interface SectionHeaderProps {
  title: string;
  action?: string;
  onAction?: () => void;
}

// Tiêu đề mục + "Xem tất cả"
const SectionHeader = ({
  title,
  action = 'Xem tất cả',
  onAction,
}: SectionHeaderProps) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-xl text-foreground font-jakarta-bold">{title}</Text>
    {onAction ? (
      <Pressable onPress={onAction} hitSlop={8}>
        <Text className="text-sm text-muted-foreground font-jakarta-medium">
          {action}
        </Text>
      </Pressable>
    ) : null}
  </View>
);

export default SectionHeader;
