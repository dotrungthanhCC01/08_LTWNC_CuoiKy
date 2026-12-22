import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import BadgeIconButton from '../../../shared/components/BadgeIconButton';
import { SharedNavProp } from '../../../navigation/types';
import { useUnreadChatCount } from '../store/useChatStore';

// Nút tin nhắn trên header (Home của khách, Dashboard của chủ trọ) — đặt cạnh NotificationBellButton.
// Hiện tổng tin chưa đọc, bấm mở danh sách hội thoại.
const ChatHeaderButton = () => {
  const navigation = useNavigation<SharedNavProp>();
  const count = useUnreadChatCount();
  return (
    <BadgeIconButton
      icon={MessageCircle}
      label="Tin nhắn"
      count={count}
      onPress={() => navigation.navigate('ChatList')}
    />
  );
};

export default ChatHeaderButton;
