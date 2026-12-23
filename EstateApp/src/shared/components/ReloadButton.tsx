import React from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { RotateCw } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

interface ReloadButtonProps {
  onPress: () => void;
  loading?: boolean;
}

const ReloadButton = ({ onPress, loading }: ReloadButtonProps) => (
  <Pressable
    onPress={loading ? undefined : onPress}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel="Tải lại"
    className="items-center justify-center rounded-full w-11 h-11 bg-card active:opacity-70"
  >
    {loading ? (
      <ActivityIndicator size="small" color={COLORS.foreground} />
    ) : (
      <RotateCw size={19} color={COLORS.foreground} />
    )}
  </Pressable>
);

export default ReloadButton;
