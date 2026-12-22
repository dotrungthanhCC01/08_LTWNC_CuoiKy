import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../../shared/theme/colors';
import { AppNotification } from '../types/notifications.types';
import { listTime, metaOf } from '../utils/notificationMeta';

interface NotificationItemProps {
  item: AppNotification;
  onPress: (n: AppNotification) => void;
}

// 1 thẻ thông báo: icon theo loại, tiêu đề + giờ, nội dung, chấm cam = chưa đọc.
// Chưa đọc: thẻ có bóng, chữ đậm. Đã đọc: thẻ phẳng viền mảnh, chữ nhạt hơn.
const NotificationItem = ({ item, onPress }: NotificationItemProps) => {
  const { icon: Icon, bg, color } = metaOf(item.type);
  const unread = !item.readAt;

  return (
    <Pressable
      onPress={() => onPress(item)}
      className={`flex-row gap-3 p-4 rounded-3xl active:opacity-70 ${
        unread ? 'bg-card' : 'bg-card border border-border/60'
      }`}
      style={unread ? styles.shadow : undefined}
    >
      <View
        className={`items-center justify-center w-11 h-11 rounded-2xl ${bg}`}
      >
        <Icon size={20} color={color} />
      </View>
      <View className="flex-1 gap-1">
        <View className="flex-row items-start gap-2">
          <Text
            numberOfLines={2}
            className={`flex-1 text-[15px] leading-5 ${
              unread
                ? 'text-foreground font-jakarta-bold'
                : 'text-foreground/80 font-jakarta-semibold'
            }`}
          >
            {item.title}
          </Text>
          <Text className="mt-0.5 text-xs text-muted-foreground font-jakarta">
            {listTime(item.createdAt)}
          </Text>
          {unread ? (
            <View
              className="w-2 h-2 mt-1.5 rounded-full"
              style={{ backgroundColor: COLORS.warning }}
            />
          ) : null}
        </View>
        {item.body ? (
          <Text
            numberOfLines={2}
            className="text-[13px] leading-5 text-muted-foreground font-jakarta"
          >
            {item.body}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

export default NotificationItem;

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#121212',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
