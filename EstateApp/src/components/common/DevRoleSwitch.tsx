import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '../../types/User.type';

const DEV_USERS: Record<UserRole, { label: string; name: string }> = {
  TENANT: { label: 'Khách', name: 'Khách (dev)' },
  LANDLORD: { label: 'Chủ trọ', name: 'Chủ trọ (dev)' },
};

// ⚠️ CHỈ DÙNG KHI DEV: vào thẳng giao diện từng role khi chưa có đăng nhập thật.
// __DEV__ = false ở bản build thật → tự ẩn. Hoàng làm xong đăng nhập thì xoá file này.
const DevRoleSwitch = () => {
  const signIn = useAuthStore(state => state.signIn);

  if (!__DEV__) {
    return null;
  }

  return (
    <View className="flex-row items-center justify-center gap-2 mt-3">
      <Text className="text-xs text-gray-400 font-jakarta">[Dev] Vào thử:</Text>
      {(Object.keys(DEV_USERS) as UserRole[]).map(role => (
        <Pressable
          key={role}
          hitSlop={6}
          onPress={() =>
            signIn({
              id: `dev-${role}`,
              name: DEV_USERS[role].name,
              email: `${role.toLowerCase()}@dev.local`,
              role,
            })
          }
          className="px-3 py-1 bg-gray-200 rounded-full active:opacity-70"
        >
          <Text className="text-xs text-gray-700 font-jakarta-semibold">
            {DEV_USERS[role].label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};

export default DevRoleSwitch;
