import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { COLORS } from '../../../shared/theme/colors';
import { AppNotification } from '../types/notifications.types';
import { metaOf, timeAgo } from '../utils/notificationMeta';

interface NotificationItemProps {
  item: AppNotification;
  onPress: (n: AppNotification) => void;
  // Kẻ ngăn cách với dòng phía trên (không kẻ cho dòng đầu nhóm)
  divider?: boolean;
}

// 1 dòng thông báo: icon theo loại, tiêu đề, nội dung, thời gian, chấm vàng = chưa đọc
const NotificationItem = ({ item, onPress, divider }: NotificationItemProps) => {
  const { icon: Icon, bg, color } = metaOf(item.type);
  const unread = !item.readAt;

  return (
    <Pressable
      onPress={() => onPress(item)}
      className={`flex-row gap-3 py-4 active:opacity-70 ${divider ? 'border-t border-border' : ''}`}
    >
      <View className={`items-center justify-center w-10 h-10 rounded-full ${bg}`}>
        <Icon size={18} color={color} />
      </View>
      <View className="flex-1 gap-1">
        <Text
          className={`text-sm text-foreground ${unread ? 'font-jakarta-bold' : 'font-jakarta-semibold'}`}
        >
          {item.title}
        </Text>
        {item.body ? (
          <Text numberOfLines={2} className="text-sm leading-5 text-muted-foreground font-jakarta">
            {item.body}
          </Text>
        ) : null}
        <Text className="text-xs text-muted-foreground font-jakarta">
          {timeAgo(item.createdAt)}
        </Text>
      </View>
      {unread ? (
        <View
          className="w-2 h-2 mt-2 rounded-full"
          style={{ backgroundColor: COLORS.warning }}
        />
      ) : null}
    </Pressable>
  );
};

export default NotificationItem;
