import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ClipboardList } from 'lucide-react-native';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { LandlordNavProp } from '../../../navigation/types';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import DepositRow from '../components/DepositRow';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import {
  canWithdraw,
  DepositFilter,
  FILTERS,
  formatVnd,
  matchFilter,
  ownerShare,
} from '../utils/depositLabels';

// Tab "Đơn cọc" (chủ trọ): GET /deposits/mine + /withdrawals/mine.
// Thẻ "Có thể rút" ở đầu → tab Ví; lọc theo Chờ chốt / Đã chốt / Đã chi / Đã hoàn.
const OrdersScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const { deposits, withdrawals, loaded, loading, error, load } = useLandlordDepositStore();
  const [filter, setFilter] = useState<DepositFilter>('ALL');

  // Mở tab (và mỗi lần quay lại) thì tải lại: tiền / trạng thái đơn phải luôn mới
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const rows = useMemo(() => deposits.filter(d => matchFilter(d, filter)), [deposits, filter]);
  const withdrawable = useMemo(
    () => deposits.filter(d => canWithdraw(d, withdrawals)).reduce((s, d) => s + ownerShare(d), 0),
    [deposits, withdrawals],
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <View>
          <Text className="text-2xl text-foreground font-jakarta-bold">Đơn cọc</Text>
          <Text className="text-sm text-muted-foreground font-jakarta">
            {deposits.length} đơn vào tin của bạn
          </Text>
        </View>
        <NotificationBellButton />
      </View>

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={d => d.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.list, { paddingBottom: getTabBarSpace(insets.bottom) }]}
          refreshControl={
            <RefreshControl refreshing={loaded && loading} onRefresh={load} tintColor={COLORS.foreground} />
          }
          ListHeaderComponent={
            <View className="gap-4 pb-3">
              {/* Có thể rút → tab Ví */}
              <Pressable
                onPress={() => navigation.navigate('LandlordTabs', { screen: 'WalletTab' })}
                className="flex-row items-center p-5 bg-card rounded-[28px] active:opacity-90"
                style={styles.card}
              >
                <View className="flex-1">
                  <Text className="text-sm text-muted-foreground font-jakarta">Có thể rút</Text>
                  <Text className="mt-1 text-2xl text-foreground font-jakarta-bold">
                    {formatVnd(withdrawable)}
                  </Text>
                </View>
                <View className="px-4 py-2.5 rounded-full bg-foreground">
                  <Text className="text-sm text-primary-foreground font-jakarta-semibold">Rút tiền</Text>
                </View>
              </Pressable>

              {/* Bộ lọc */}
              {/* Cuộn tràn sát 2 mép màn hình (bù padding 20 của danh sách) */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipsScroll}
                contentContainerStyle={styles.chips}
              >
                {FILTERS.map(f => {
                  const on = f.key === filter;
                  return (
                    <Pressable
                      key={f.key}
                      onPress={() => setFilter(f.key)}
                      className={`px-4 py-2 rounded-full ${on ? 'bg-foreground' : 'bg-card'}`}
                    >
                      <Text
                        className={`text-sm font-jakarta-medium ${
                          on ? 'text-primary-foreground' : 'text-foreground'
                        }`}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}>
              <View
                className={`px-5 bg-card ${index === 0 ? 'rounded-t-3xl' : ''} ${
                  index === rows.length - 1 ? 'rounded-b-3xl' : ''
                }`}
              >
                <DepositRow
                  deposit={item}
                  withdrawals={withdrawals}
                  divider={index > 0}
                  onPress={() => navigation.navigate('OrderDetail', { id: item.id })}
                />
              </View>
            </Animated.View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={ClipboardList}
              title={filter === 'ALL' ? 'Chưa có đơn cọc' : 'Không có đơn nào'}
              description={
                filter === 'ALL'
                  ? 'Khi người thuê đặt cọc vào tin của bạn, đơn sẽ hiện ở đây.'
                  : 'Thử chọn bộ lọc khác.'
              }
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4 },
  chipsScroll: { marginHorizontal: -20 },
  chips: { gap: 8, paddingHorizontal: 20 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default OrdersScreen;
