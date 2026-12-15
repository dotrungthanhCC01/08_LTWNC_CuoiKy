import React from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface PressScaleProps {
  className?: string;
  onPress?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

// Nút co lại khi nhấn, nhả ra thì bật về
const PressScale = ({
  className,
  onPress,
  disabled,
  children,
}: PressScaleProps) => {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => (scale.value = withSpring(0.96))}
      onPressOut={() => (scale.value = withSpring(1))}
    >
      <Animated.View style={style}>
        <View className={`${className ?? ''} ${disabled ? 'opacity-50' : ''}`}>
          {children}
        </View>
      </Animated.View>
    </Pressable>
  );
};

export default PressScale;
