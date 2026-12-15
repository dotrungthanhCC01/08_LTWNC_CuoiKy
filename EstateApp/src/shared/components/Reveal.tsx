import React from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface RevealProps {
  delay?: number;
  className?: string;
  children: React.ReactNode;
}

// Hiệu ứng vào màn: trượt lên + nảy nhẹ, mỗi khối trễ hơn khối trước.
// Animated.View của reanimated không nhận className → bọc View thường bên trong.
const Reveal = ({ delay = 0, className, children }: RevealProps) => (
  <Animated.View
    entering={FadeInDown.delay(delay).duration(700).springify().damping(14)}
  >
    <View className={className}>{children}</View>
  </Animated.View>
);

export default Reveal;
