import React from 'react';
import { Image, Text, View } from 'react-native';
import { APP_NAME } from '../theme/colors';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  hideText?: boolean;
}

export const LOGO_SOURCE = require('../../../assets/brand/logo.png');

const SIZES = {
  sm: { image: 'w-8 h-8', text: 'text-base' },
  md: { image: 'w-10 h-10', text: 'text-xl' },
  lg: { image: 'w-24 h-24', text: 'text-3xl' },
};

const AppLogo = ({ size = 'md', hideText }: AppLogoProps) => {
  const s = SIZES[size];
  return (
    <View
      className={`items-center ${size === 'lg' ? 'gap-3' : 'flex-row gap-2'}`}
    >
      <Image
        source={LOGO_SOURCE}
        resizeMode="contain"
        className={s.image}
      />
      {hideText ? null : (
        <Text
          className={`${s.text} text-foreground font-jakarta-bold tracking-wide`}
        >
          {APP_NAME}
        </Text>
      )}
    </View>
  );
};

export default AppLogo;
