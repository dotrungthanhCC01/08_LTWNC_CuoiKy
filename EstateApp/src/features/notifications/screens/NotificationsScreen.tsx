import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BellOff } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import NotificationItem from '../components/NotificationItem';
import { useOpenNotification } from '../hooks/useOpenNotification';
import {
  useNotificationStore,
  useUnreadNotificationCount,
} from '../store/useNotificationStore';
import { groupByDay } from '../utils/notificationMeta';

// Thông báo (dùng chung 2 role): GET /notifications, thông báo mới tới qua socket.
// Bấm 1 thông báo → đánh dấu đã đọc + mở màn liên quan (đơn cọc, rút tiền, tin đăng...)
const NotificationsScreen = () => {
  const insets = useSafeAreaInsets();
  const {
    items,
    loaded,
    loading,
    loadingMore,
    error,
    load,
    loadMore,
    markAllRead,
  } = useNotificationStore();
  const unread = useUnreadNotificationCount();
  const open = useOpenNotification();
  const sections = useMemo(() => groupByDay(items), [items]);

  // Store đã tải lúc đăng nhập; mở màn thì làm mới cho chắc
  useEffect(() => {
    load();
  }, [load]);

  const readAllButton =
    unread > 0 ? (
      <Pressable
        onPress={markAllRead}
        hitSlop={8}
        className="px-4 py-2 rounded-full bg-card"
      >
        <Text className="text-sm text-foreground font-jakarta-medium">
          Đọc tất cả
        </Text>
      </Pressable>
    ) : null;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Thông báo"
        subtitle={unread > 0 ? `${unread} chưa đọc` : undefined}
        right={readAllButton}
      />

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={n => n.id}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={loaded && loading}
              onRefresh={load}
              tintColor={COLORS.foreground}
            />
          }
          renderSectionHeader={({ section }) => (
            <Text className="mt-4 mb-2 ml-1 text-sm text-muted-foreground font-jakarta-medium">
              {section.title}
            </Text>
          )}
          // Mỗi nhóm là 1 thẻ trắng bo góc: bo trên ở dòng đầu, bo dưới ở dòng cuối
          renderItem={({ item, index, section }) => (
            // Hiệu ứng vào giống thẻ tin ở Home: trượt lên lần lượt
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}
            >
              <View
                className={`px-5 bg-card ${
                  index === 0 ? 'rounded-t-3xl' : ''
                } ${index === section.data.length - 1 ? 'rounded-b-3xl' : ''}`}
              >
                <NotificationItem
                  item={item}
                  onPress={open}
                  divider={index > 0}
                />
              </View>
            </Animated.View>
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator className="py-4" color={COLORS.foreground} />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon={BellOff}
              title="Chưa có thông báo"
              description="Đặt cọc, rút tiền, lịch xem phòng... có cập nhật mới sẽ hiện ở đây."
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20 },
});
