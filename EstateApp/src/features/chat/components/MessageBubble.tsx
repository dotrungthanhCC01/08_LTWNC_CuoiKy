import React from 'react';
import { Text, View } from 'react-native';
import { ChatMessage } from '../types/chat.types';
import { clock, splitListingLinks } from '../utils/chatFormat';
import ListingRefCard from './ListingRefCard';

interface MessageBubbleProps {
  message: ChatMessage;
  mine: boolean;
  onPressListing?: (listingId: string) => void;
}

// Bong bóng tin nhắn: của mình nền đen bên phải, của người kia nền trắng bên trái.
// Dòng link "/properties/<id>" trong tin được vẽ thành thẻ tin đăng.
const MessageBubble = ({ message, mine, onPressListing }: MessageBubbleProps) => {
  const { body, listingIds } = splitListingLinks(message.text);

  return (
    <View className={`max-w-[78%] gap-1 ${mine ? 'self-end items-end' : 'self-start items-start'}`}>
      <View
        className={`gap-2 px-4 py-3 ${
          mine ? 'bg-foreground rounded-3xl rounded-br-md' : 'bg-card rounded-3xl rounded-bl-md'
        } ${listingIds.length ? 'pt-2 px-2' : ''}`}
      >
        {listingIds.map(id => (
          <ListingRefCard key={id} listingId={id} onPress={onPressListing} />
        ))}
        {body ? (
          <Text
            className={`text-base leading-6 font-jakarta ${
              mine ? 'text-primary-foreground' : 'text-foreground'
            } ${listingIds.length ? 'px-2 pb-1' : ''}`}
          >
            {body}
          </Text>
        ) : null}
      </View>
      <Text className="px-1 text-[11px] text-muted-foreground font-jakarta">
        {clock(message.createdAt)}
      </Text>
    </View>
  );
};

export default MessageBubble;
