import { Animated, StyleSheet, View } from 'react-native';
import React, { useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';

interface TabIconProps {
  focused: boolean;
  children: React.ReactNode;
  dotColor?: string;
}

const TabIcon = ({ children, dotColor }: TabIconProps) => {
  const focused = useIsFocused();

  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true, // chạy trên native thread → mượt, không giật
      speed: 14,
      bounciness: 6,
    }).start();
  }, [focused, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  return (
    <View className="items-center">
      <Animated.View style={{ transform: [{ translateY }] }}>
        {children}
      </Animated.View>

      <Animated.View
        style={[
          styles.dot,
          dotColor ? { backgroundColor: dotColor } : null,
          { opacity: progress, transform: [{ scale: progress }] },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    bottom: -10,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1B181B',
  },
});

export default TabIcon;
