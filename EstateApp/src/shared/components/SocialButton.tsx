import React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import PressScale from './PressScale';
import { COLORS } from '../theme/colors';

interface SocialButtonProps {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  loading?: boolean;
}

const SocialButton = ({ icon, label, onPress, loading }: SocialButtonProps) => (
  <PressScale
    onPress={loading ? undefined : onPress}
    className={`flex-row items-center justify-center gap-3 py-3.5 bg-card rounded-full ${loading ? 'opacity-70' : ''}`}
  >
    {loading ? <ActivityIndicator size="small" color={COLORS.foreground} /> : icon}
    <Text className="text-base text-foreground font-jakarta-medium">
      {label}
    </Text>
  </PressScale>
);

export default SocialButton;
