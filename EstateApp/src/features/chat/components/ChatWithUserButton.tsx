import React, { useState } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import { useChatStore } from '../store/useChatStore';
import { appAlert } from '../../../shared/components/AppDialog';

interface ChatWithUserButtonProps {
  userId: string;
  variant?: 'soft' | 'dark';
}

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
      appAlert('Không mở được tin nhắn', getErrorMessage(e));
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
