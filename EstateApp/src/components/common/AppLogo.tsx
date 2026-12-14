import React from 'react';
import { Text, View } from 'react-native';
import { House } from 'lucide-react-native';
import { APP_NAME } from '../../constants/colors';

interface AppLogoProps {
  // light: chữ trắng trên ảnh nền (Onboarding, Login) | dark: chữ đen trên nền sáng
  variant?: 'light' | 'dark';
  size?: 'md' | 'lg';
}

// Logo ngôi nhà + tên app, dùng chung cho Splash, Onboarding, Login, Register...
const AppLogo = ({ variant = 'light', size = 'md' }: AppLogoProps) => {
  const isLight = variant === 'light';
  const isLarge = size === 'lg';
  return (
    <View className={`flex-row items-center ${isLarge ? 'gap-3' : 'gap-2'}`}>
      <View
        className={`items-center justify-center border ${
          isLarge ? 'w-16 h-16 rounded-2xl' : 'w-10 h-10 rounded-xl'
        } ${
          isLight
            ? 'bg-white/20 border-white/30'
            : 'bg-[#1B181C] border-[#1B181C]'
        }`}
      >
        <House size={isLarge ? 32 : 20} color="white" />
      </View>
      <Text
        className={`font-jakarta-bold ${isLarge ? 'text-3xl' : 'text-lg'} ${
          isLight ? 'text-white' : 'text-[#1B181C]'
        }`}
      >
        {APP_NAME}
      </Text>
    </View>
  );
};

export default AppLogo;
