import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { ErrorView } from '../../../shared/components/StateViews';
import { SharedRoute } from '../../../navigation/types';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useOpenNotification } from '../hooks/useOpenNotification';
import { useNotificationStore } from '../store/useNotificationStore';
import { metaOf, targetOf, timeAgo } from '../utils/notificationMeta';

// Tên nút theo màn đích
const TARGET_LABEL: Record<string, string> = {
  OrderDetail: 'Xem đơn cọc',
  LandlordTabs: 'Xem danh sách đơn',
  WithdrawalHistory: 'Xem lịch sử rút tiền',
  PropertyManagementDetail: 'Xem tin đăng',
  PropertyDetail: 'Xem tin đăng',
  Transactions: 'Xem giao dịch',
};

const fullTime = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

// Chi tiết 1 thông báo (dùng chung 2 role). BE không có GET /notifications/:id
// → lấy từ danh sách trong store (đã tải lúc đăng nhập / mở màn Thông báo).
const NotificationDetailScreen = () => {
  const { id } = useRoute<SharedRoute<'NotificationDetail'>>().params;
  const insets = useSafeAreaInsets();
  const item = useNotificationStore(s => s.items.find(n => n.id === id));
  const markRead = useNotificationStore(s => s.markRead);
  const role = useAuthStore(s => s.user?.role);
  const open = useOpenNotification();

  useEffect(() => {
    markRead([id]);
  }, [id, markRead]);

  if (!item) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScreenHeader title="Chi tiết thông báo" />
        <ErrorView message="Không tìm thấy thông báo này. Có thể nó đã quá cũ." />
      </SafeAreaView>
    );
  }

  const { icon: Icon, bg, color } = metaOf(item.type);
  const target = targetOf(item, role);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title="Chi tiết thông báo" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View className="gap-4 p-6 bg-card rounded-[28px]" style={styles.card}>
          <View
            className={`items-center justify-center w-14 h-14 rounded-2xl ${bg}`}
          >
            <Icon size={26} color={color} />
          </View>
          <Text className="text-xl text-foreground font-jakarta-bold">
            {item.title}
          </Text>
          <Text className="text-xs text-muted-foreground font-jakarta">
            {/* Chỉ thêm "5 phút trước"/"3 giờ trước" cho tin trong ngày, tin cũ hơn thì ngày giờ là đủ */}
            {fullTime(item.createdAt)}
            {timeAgo(item.createdAt).includes('·') ? '' : ` · ${timeAgo(item.createdAt)}`}
          </Text>
          {item.body ? (
            <Text className="text-base leading-6 text-foreground font-jakarta">
              {item.body}
            </Text>
          ) : null}
        </View>

        {target ? (
          <PrimaryButton
            title={TARGET_LABEL[target.name] ?? 'Xem chi tiết'}
            onPress={() => open(item, true)}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

export default NotificationDetailScreen;

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});
