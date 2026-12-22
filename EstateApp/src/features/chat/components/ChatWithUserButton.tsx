import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import { useChatStore } from '../store/useChatStore';

interface ChatWithUserButtonProps {
  // Người muốn nhắn (vd chủ trọ nhắn người thuê của 1 đơn cọc)
  userId: string;
  // Nền nút: 'soft' = xám nhạt (trong thẻ trắng), 'dark' = đen
  variant?: 'soft' | 'dark';
}

// Nút tròn nhắn tin với 1 người: mở (hoặc tạo) hội thoại người thuê – chủ trọ rồi vào khung chat
const ChatWithUserButton = ({ userId, variant = 'soft' }: ChatWithUserButtonProps) => {
  const navigation = useNavigation<SharedNavProp>();
  const open = useChatStore(s => s.open);
  const [opening, setOpening] = useState(false);
  const dark = variant === 'dark';

  const onPress = async () => {
    setOpening(true);
    try {
      const conv = await open({ type: 'TENANT_LANDLORD', participantId: userId });
      navigation.navigate('ChatRoom', { conversationId: conv.id });
    } catch (e) {
      Alert.alert('Không mở được tin nhắn', getErrorMessage(e));
    } finally {
      setOpening(false);
    }
  };

  const color = dark ? COLORS.background : COLORS.foreground;
  return (
    <Pressable
      onPress={onPress}
      disabled={opening}
      accessibilityRole="button"
      accessibilityLabel="Nhắn tin"
      className={`items-center justify-center w-11 h-11 rounded-full active:opacity-70 ${
        dark ? 'bg-foreground' : 'bg-background'
      }`}
    >
      {opening ? <ActivityIndicator size="small" color={color} /> : <MessageCircle size={18} color={color} />}
    </Pressable>
  );
};

export default ChatWithUserButton;
