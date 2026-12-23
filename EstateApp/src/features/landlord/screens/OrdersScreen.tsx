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
import CornerLink from '../../../shared/components/CornerLink';
import Money from '../../../shared/components/Money';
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
  matchFilter,
  ownerShare,
} from '../utils/depositLabels';

// Ô số nhỏ: số đơn của 1 nhóm, bấm để lọc
const StatTile = ({ label, count, on, onPress }: { label: string; count: number; on: boolean; onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    className={`flex-1 gap-3 p-4 rounded-[22px] ${on ? 'bg-foreground' : 'bg-card'}`}
    style={on ? undefined : styles.card}
  >
    <Text className={`text-xs font-jakarta-medium ${on ? 'text-primary-foreground' : 'text-muted-foreground'}`}>
      {label}
    </Text>
    <Text
      className={`text-[26px] leading-[30px] font-jakarta ${on ? 'text-primary-foreground' : 'text-foreground'}`}
      style={styles.nums}
    >
      {count}
    </Text>
  </Pressable>
);

// Tab "Đơn cọc" (chủ trọ): GET /deposits/mine + /withdrawals/mine.
// Thẻ "Có thể rút ngay" → tab Ví; 3 ô đếm đơn theo nhóm; lọc Chờ chốt / Đã chốt / Đã chi / Đã hoàn.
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
  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map(f => [f.key, deposits.filter(d => matchFilter(d, f.key)).length])),
    [deposits],
  ) as Record<DepositFilter, number>;
  const ready = useMemo(() => deposits.filter(d => canWithdraw(d, withdrawals)), [deposits, withdrawals]);
  const readyVnd = ready.reduce((s, d) => s + ownerShare(d), 0);
  const toggle = (f: DepositFilter) => setFilter(cur => (cur === f ? 'ALL' : f));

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
            <View className="gap-3 pb-4">
              {/* Có thể rút ngay → tab Ví */}
              <Animated.View entering={FadeInDown.duration(400)}>
                <View className="p-5 bg-card rounded-[28px]" style={styles.card}>
                  <View className="flex-row items-start justify-between">
                    <Text className="text-base text-foreground font-jakarta">Có thể rút ngay</Text>
                    <CornerLink
                      label="Mở ví"
                      onPress={() => navigation.navigate('LandlordTabs', { screen: 'WalletTab' })}
                    />
                  </View>
                  <View className="flex-row items-end justify-between gap-3 mt-3">
                    <View className="flex-1">
                      <Money value={readyVnd} className="text-[34px] leading-[40px] text-foreground" />
                      <Text className="mt-1 text-xs text-muted-foreground font-jakarta">
                        {ready.length
                          ? `Từ ${ready.length} đơn đã chốt hoặc người thuê hủy cọc`
                          : 'Chưa có đơn nào đủ điều kiện rút'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => navigation.navigate('Withdraw')}
                      disabled={!ready.length}
                      className={`px-4 py-3 rounded-full bg-foreground ${ready.length ? '' : 'opacity-30'}`}
                    >
                      <Text className="text-sm text-primary-foreground font-jakarta-semibold">Rút tiền</Text>
                    </Pressable>
                  </View>
                </View>
              </Animated.View>

              {/* 3 ô đếm: bấm để lọc nhanh */}
              <Animated.View entering={FadeInDown.delay(60).duration(400)}>
                <View className="flex-row gap-2.5">
                  {(['WAITING', 'CLOSED', 'PAID_OUT'] as const).map(k => (
                    <StatTile
                      key={k}
                      label={FILTERS.find(f => f.key === k)!.label}
                      count={counts[k]}
                      on={filter === k}
                      onPress={() => toggle(k)}
                    />
                  ))}
                </View>
              </Animated.View>

              {/* Bộ lọc: cuộn tràn sát 2 mép màn hình (bù padding 20 của danh sách) */}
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
                      className={`flex-row items-center gap-1.5 px-4 py-2 rounded-full ${
                        on ? 'bg-foreground' : 'bg-card'
                      }`}
                    >
                      <Text
                        className={`text-sm font-jakarta-medium ${
                          on ? 'text-primary-foreground' : 'text-foreground'
                        }`}
                      >
                        {f.label}
                      </Text>
                      <Text
                        className={`text-xs font-jakarta ${on ? 'text-primary-foreground' : 'text-muted-foreground'}`}
                      >
                        {counts[f.key]}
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
                className={`px-4 bg-card ${index === 0 ? 'rounded-t-[28px]' : ''} ${
                  index === rows.length - 1 ? 'rounded-b-[28px]' : ''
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
                  ? 'Khi người thuê đặt cọc vào tin của bạn và admin xác nhận đã nhận tiền, đơn sẽ hiện ở đây.'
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
  nums: { fontVariant: ['tabular-nums'] },
});

export default OrdersScreen;
