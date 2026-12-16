import React from 'react';
import { Pressable } from 'react-native';
import { ArrowUpRight, LucideIcon } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

interface CornerLinkProps {
  onPress: () => void;
  // Nhãn đọc màn hình, vd "Xem lệnh rút"
  label: string;
  icon?: LucideIcon;
}

// Nút tròn nhỏ ở góc thẻ để đi tới màn chi tiết (giống CornerLink ở trang Tổng quan chủ trọ của web)
const CornerLink = ({ onPress, label, icon: Icon = ArrowUpRight }: CornerLinkProps) => (
  <Pressable
    onPress={onPress}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel={label}
    className="items-center justify-center w-10 h-10 rounded-full bg-background active:bg-secondary"
  >
    <Icon size={18} color={COLORS.foreground} />
  </Pressable>
);

export default CornerLink;
