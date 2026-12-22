import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import { useChatStore } from '../store/useChatStore';

interface ChatWithOwnerButtonProps {
  ownerId: string;
  listingId: string;
  listingTitle?: string;
}

// Nút tròn "Nhắn tin" ở chi tiết tin (người thuê): mở / tạo hội thoại với chủ trọ rồi vào khung chat.
// Mỗi cặp người thuê – chủ trọ chỉ 1 hội thoại (không gửi listingId, giống web);
// tin đang xem được gửi kèm thành thẻ ở tin nhắn đầu tiên (askingListingId).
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
      Alert.alert('Không mở được tin nhắn', getErrorMessage(e));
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
