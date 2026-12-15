import React from 'react';
import { Pressable, Text } from 'react-native';

interface AuthFooterLinkProps {
  text: string;
  action: string;
  onPress: () => void;
}

// Dòng chân trang kiểu "Chưa có tài khoản? Đăng ký"
const AuthFooterLink = ({ text, action, onPress }: AuthFooterLinkProps) => (
  <Pressable onPress={onPress} hitSlop={8} className="items-center">
    <Text className="text-base text-muted-foreground font-jakarta">
      {text}{' '}
      <Text className="underline text-foreground font-jakarta-semibold">
        {action}
      </Text>
    </Text>
  </Pressable>
);

export default AuthFooterLink;
