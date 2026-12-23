import React from 'react';
import Svg, { Path } from 'react-native-svg';

type IconProps = { size?: number; color?: string };

export const GoogleIcon = ({ size = 20, color = '#1F2937' }: IconProps) => (
  <Svg width={size} height={size} viewBox="4 4 40 40">
    <Path
      fill={color}
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
    />
  </Svg>
);
