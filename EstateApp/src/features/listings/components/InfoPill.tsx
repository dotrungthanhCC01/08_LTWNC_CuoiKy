import React from 'react';
import { Text, View } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

interface InfoPillProps {
  icon: LucideIcon;
  label: string;
  className?: string;
}

// Viên nhỏ icon + chữ: "Ba Đình", "2 PN", "45 m²"...
const InfoPill = ({ icon: Icon, label, className = '' }: InfoPillProps) => (
  <View
    className={`flex-row items-center gap-1 px-2.5 py-1.5 rounded-full border border-border ${className}`}
  >
    <Icon size={13} color={COLORS.mutedForeground} />
    <Text
      numberOfLines={1}
      className="text-xs text-foreground font-jakarta-medium"
    >
      {label}
    </Text>
  </View>
);

export default InfoPill;
