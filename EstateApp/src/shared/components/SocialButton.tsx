import React from 'react';
import { Text } from 'react-native';
import PressScale from './PressScale';

interface SocialButtonProps {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
}

const SocialButton = ({ icon, label, onPress }: SocialButtonProps) => (
  <PressScale
    onPress={onPress}
    className="flex-row items-center justify-center gap-3 py-3.5 bg-card rounded-full"
  >
    {icon}
    <Text className="text-base text-foreground font-jakarta-medium">
      {label}
    </Text>
  </PressScale>
);

export default SocialButton;
