import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '../../../shared/theme/colors';

// 1 chấm nhảy lên xuống, lệch pha theo thứ tự
const Dot = ({ index }: { index: number }) => {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      index * 150,
      withRepeat(withSequence(withTiming(-4, { duration: 300 }), withTiming(0, { duration: 300 })), -1),
    );
  }, [index, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[style, styles.dot]}
    />
  );
};

// Bong bóng "đang nhập…" của người kia
const TypingBubble = ({ name }: { name: string }) => (
  <View className="self-start gap-1">
    <View className="flex-row items-center gap-1.5 px-4 py-4 bg-card rounded-3xl rounded-bl-md">
      {[0, 1, 2].map(i => (
        <Dot key={i} index={i} />
      ))}
    </View>
    <Text className="px-1 text-[11px] text-muted-foreground font-jakarta">
      {name} đang nhập…
    </Text>
  </View>
);

export default TypingBubble;

const styles = StyleSheet.create({
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.mutedForeground },
});
