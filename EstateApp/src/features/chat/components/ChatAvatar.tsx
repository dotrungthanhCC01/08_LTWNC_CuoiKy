import React from 'react';
import { Text, View } from 'react-native';
import { Headphones } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { initials } from '../utils/chatFormat';

interface ChatAvatarProps {
  name: string;
  // Kênh hỗ trợ: nền đen, icon tai nghe
  support?: boolean;
  online?: boolean;
  size?: number;
}

// Avatar chữ cái đầu + chấm xanh khi đang online
const ChatAvatar = ({ name, support, online, size = 48 }: ChatAvatarProps) => (
  <View
    style={{ width: size, height: size }}
    className={`items-center justify-center rounded-full ${support ? 'bg-foreground' : 'bg-secondary'}`}
  >
    {support ? (
      <Headphones size={size * 0.42} color={COLORS.background} />
    ) : (
      <Text className="text-sm text-foreground font-jakarta-semibold">{initials(name)}</Text>
    )}
    {online ? (
      <View
        accessibilityLabel="Đang hoạt động"
        className="absolute bottom-0 right-0 w-3 h-3 border-2 rounded-full border-card"
        style={{ backgroundColor: COLORS.success }}
      />
    ) : null}
  </View>
);

export default ChatAvatar;
