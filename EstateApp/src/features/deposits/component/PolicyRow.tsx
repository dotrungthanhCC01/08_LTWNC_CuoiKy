import React from 'react';
import { Text, View } from 'react-native';

interface PolicyRowProps {
  label: string;
  description: string;
  divider?: boolean;
}

const PolicyRow = ({ label, description, divider }: PolicyRowProps) => (
  <View className={`flex-row items-center gap-3 py-3 ${divider ? 'border-t border-border' : ''}`}>
    <View className="items-center w-20 py-2 rounded-full bg-secondary">
      <Text className="text-sm text-foreground font-jakarta-bold">{label}</Text>
    </View>
    <Text className="flex-1 text-sm leading-5 text-muted-foreground font-jakarta">{description}</Text>
  </View>
);

export default PolicyRow;
