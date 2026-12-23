import React, { useState } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import { useChatStore } from '../store/useChatStore';
import { appAlert } from '../../../shared/components/AppDialog';

interface ChatWithOwnerButtonProps {
  ownerId: string;
  listingId: string;
  listingTitle?: string;
}

const ChatWithOwnerButton = ({ ownerId, listingId, listingTitle }: ChatWithOwnerButtonProps) => {
  const navigation = useNavigation<SharedNavProp>();
  const open = useChatStore(s => s.open);
  const [opening, setOpening] = useState(false);

  const onPress = async () => {
    setOpening(true);
    try {
      const conv = await open({ type: 'TENANT_LANDLORD', participantId: ownerId });
      navigation.navigate('ChatRoom', {
        conversationId: conv.id,
        askingListingId: listingId,
        askingTitle: listingTitle,
      });
    } catch (e) {
      appAlert('Không mở được tin nhắn', getErrorMessage(e));
    } finally {
      setOpening(false);
    }
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={opening}
      accessibilityRole="button"
      accessibilityLabel="Nhắn tin cho chủ nhà"
      className="items-center justify-center w-11 h-11 rounded-full bg-foreground active:opacity-70"
    >
      {opening ? (
        <ActivityIndicator size="small" color={COLORS.background} />
      ) : (
        <MessageCircle size={18} color={COLORS.background} />
      )}
    </Pressable>
  );
};

export default ChatWithOwnerButton;
