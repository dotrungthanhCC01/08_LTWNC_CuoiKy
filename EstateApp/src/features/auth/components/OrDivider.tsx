import React from 'react';
import { Text, View } from 'react-native';

const OrDivider = ({ label = 'Hoặc' }: { label?: string }) => (
  <View className="flex-row items-center gap-4 my-6">
    <View className="flex-1 h-px bg-border" />
    <Text className="text-sm text-muted-foreground font-jakarta">{label}</Text>
    <View className="flex-1 h-px bg-border" />
  </View>
);

export default OrDivider;
