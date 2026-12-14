import React from 'react';
import { Pressable } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS } from '../../constants/colors';

interface EyeToggleProps {
  visible: boolean;
  onToggle: () => void;
}

// Nút con mắt ẩn/hiện mật khẩu — đặt vào prop `right` của FormField
const EyeToggle = ({ visible, onToggle }: EyeToggleProps) => (
  <Pressable onPress={onToggle} hitSlop={10}>
    {({ pressed }) =>
      visible ? (
        <EyeOff size={20} color={pressed ? COLORS.dark : COLORS.iconIdle} />
      ) : (
        <Eye size={20} color={pressed ? COLORS.dark : COLORS.iconIdle} />
      )
    }
  </Pressable>
);

export default EyeToggle;
