import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

interface BadgeIconButtonProps {
  icon: LucideIcon;
  onPress: () => void;
  // Số hiện trên chấm đỏ; 0 thì ẩn, quá 99 hiện "99+"
  count?: number;
  // Nhãn đọc màn hình, vd "Tin nhắn"
  label: string;
}

// Nút tròn trắng trên header (chuông, tin nhắn) kèm số chưa đọc ở góc
const BadgeIconButton = ({ icon: Icon, onPress, count = 0, label }: BadgeIconButtonProps) => (
  <Pressable
    onPress={onPress}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel={count > 0 ? `${label}, ${count} chưa đọc` : label}
    className="items-center justify-center rounded-full w-11 h-11 bg-card active:opacity-70"
  >
    <Icon size={20} color={COLORS.foreground} />
    {count > 0 ? (
      <View
        className="absolute items-center justify-center h-5 px-1 border-2 rounded-full -top-1 -right-1 border-background"
        style={styles.badge}
      >
        <Text className="text-[10px] text-white font-jakarta-bold">
          {count > 99 ? '99+' : count}
        </Text>
      </View>
    ) : null}
  </Pressable>
);

export default BadgeIconButton;

const styles = StyleSheet.create({
  badge: { minWidth: 20, backgroundColor: COLORS.destructive },
});
