import React from 'react';
import { Pressable, Text } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress: () => void;
  dropdown?: boolean;
}

const Chip = ({ label, active, onPress, dropdown }: ChipProps) => (
  <Pressable
    onPress={onPress}
    className={`flex-row items-center gap-1 px-4 py-2.5 rounded-full ${
      active ? 'bg-foreground' : 'bg-card'
    }`}
  >
    <Text
      className={`text-sm font-jakarta-medium ${
        active ? 'text-primary-foreground' : 'text-muted-foreground'
      }`}
    >
      {label}
    </Text>
    {dropdown ? (
      <ChevronDown
        size={15}
        color={active ? COLORS.background : COLORS.mutedForeground}
      />
    ) : null}
  </Pressable>
);

export default Chip;
