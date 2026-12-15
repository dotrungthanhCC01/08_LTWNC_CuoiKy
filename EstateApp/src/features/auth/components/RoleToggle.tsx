import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Building2, KeyRound } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { UserRole } from '../types/auth.types';

const ROLES: { value: UserRole; label: string; Icon: typeof KeyRound }[] = [
  { value: 'TENANT', label: 'Người thuê', Icon: KeyRound },
  { value: 'LANDLORD', label: 'Chủ trọ', Icon: Building2 },
];

interface RoleToggleProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
}

// Chọn vai trò khi đăng ký — BE bắt buộc trường `role`
const RoleToggle = ({ value, onChange }: RoleToggleProps) => (
  <View className="gap-2">
    <Text className="ml-1 text-[15px] text-foreground font-jakarta-medium">
      Bạn là
    </Text>
    <View className="flex-row gap-1 p-1 rounded-full bg-secondary">
      {ROLES.map(({ value: role, label, Icon }) => {
        const active = role === value;
        return (
          <Pressable
            key={role}
            onPress={() => onChange(role)}
            className={`flex-1 flex-row items-center justify-center gap-2 py-3 rounded-full ${
              active ? 'bg-foreground' : ''
            }`}
          >
            <Icon
              size={16}
              color={active ? COLORS.background : COLORS.mutedForeground}
            />
            <Text
              className={`text-sm font-jakarta-semibold ${
                active ? 'text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

export default RoleToggle;
