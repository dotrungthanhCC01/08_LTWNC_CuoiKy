import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import BadgeIconButton from '../../../shared/components/BadgeIconButton';
import { SharedNavProp } from '../../../navigation/types';
import { useUnreadChatCount } from '../store/useChatStore';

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
