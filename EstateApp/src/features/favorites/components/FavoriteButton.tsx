import React from 'react';
import { Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Heart } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { ListingSummary } from '../../listings/types/listing.types';
import { useFavoriteStore } from '../store/useFavoriteStore';

interface FavoriteButtonProps {
  listing: ListingSummary;
  size?: number;
  className?: string;
}

// Nút trái tim dùng ở mọi thẻ tin — các feature khác import component này,
// không tự gọi API yêu thích
const FavoriteButton = ({
  listing,
  size = 18,
  className = 'w-9 h-9 bg-card/90',
}: FavoriteButtonProps) => {
  const active = useFavoriteStore(s => !!s.ids[listing.id]);
  const toggle = useFavoriteStore(s => s.toggle);
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPress = () => {
    scale.value = withSequence(
      withTiming(0.8, { duration: 90 }),
      withTiming(1, { duration: 160 }),
    );
    toggle(listing);
  };

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      className={`items-center justify-center rounded-full ${className}`}
    >
      <Animated.View style={style}>
        <Heart
          size={size}
          color={active ? COLORS.destructive : COLORS.foreground}
          fill={active ? COLORS.destructive : 'transparent'}
        />
      </Animated.View>
    </Pressable>
  );
};

export default FavoriteButton;
