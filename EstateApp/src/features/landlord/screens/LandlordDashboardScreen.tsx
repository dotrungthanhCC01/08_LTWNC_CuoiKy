import React, { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { LandlordNavProp } from '../../../navigation/types';
import { useAuthStore } from '../../auth/store/useAuthStore';
import ChatHeaderButton from '../../chat/components/ChatHeaderButton';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import { viewingsApi } from '../../viewings/api/viewings.api';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import { useMyListingStore } from '../store/useMyListingStore';
import WalletSummary from '../../wallet/components/WalletSummary';
import { useWalletStore } from '../../wallet/store/useWalletStore';

const StatTile = ({
  label,
  value,
  hint,
  onPress,
}: {
  label: string;
  value: number;
  hint?: string;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={styles.card} className="flex-1 gap-2 p-4 rounded-[22px] bg-card active:opacity-80">
    <Text className="text-xs text-muted-foreground font-jakarta-medium">{label}</Text>
    <Text className="text-[26px] leading-[30px] text-foreground font-jakarta" style={styles.nums}>
      {value}
    </Text>
    {hint ? <Text className="text-[11px] text-muted-foreground font-jakarta">{hint}</Text> : null}
  </Pressable>
);

const LandlordDashboardScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const listings = useMyListingStore();
  const deposits = useLandlordDepositStore();
  const viewings = useAsync(() => viewingsApi.mine(), []);

  const reloadAll = useCallback(() => {
    useMyListingStore.getState().load();
    useLandlordDepositStore.getState().load();
    useWalletStore.getState().load();
  }, []);
  useFocusEffect(reloadAll);

  const live = listings.listings.filter(l => l.approvalStatus === 'APPROVED' && l.status === 'AVAILABLE').length;
  const pending = listings.listings.filter(l => l.approvalStatus === 'PENDING_REVIEW').length;
  const rented = listings.listings.filter(
    l => l.status === 'HELD' || l.status === 'DEPOSITED' || l.status === 'RENTED',
  ).length;

  const depositTodo = deposits.deposits.filter(d => d.allowedActions.includes('CONFIRM_MOVE_OUT')).length;
  const viewingTodo = (viewings.data ?? []).filter(
    v => v.status === 'REQUESTED' || v.status === 'CANCEL_REQUESTED',
  ).length;

  const walletLoading = useWalletStore(s => s.loaded && s.loading);
  const refreshing = listings.loading || deposits.loading || walletLoading || viewings.refreshing;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-5 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: getTabBarSpace(insets.bottom) }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              reloadAll();
              viewings.refresh();
            }}
            tintColor={COLORS.foreground}
          />
        }
      >
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => navigation.navigate('LandlordTabs', { screen: 'AccountTab' })}
            className="flex-row items-center flex-1 gap-3 active:opacity-70"
          >
            <View className="items-center justify-center w-12 h-12 rounded-full bg-foreground">
              <Text className="text-base text-primary-foreground font-jakarta-bold">
                {user?.fullName.trim().charAt(0).toUpperCase() ?? '?'}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm text-muted-foreground font-jakarta">Tổng quan</Text>
              <Text numberOfLines={1} className="text-lg text-foreground font-jakarta-bold">
                {user?.fullName}
              </Text>
            </View>
          </Pressable>
          <View className="flex-row gap-2">
            <ChatHeaderButton />
            <NotificationBellButton />
          </View>
        </View>

        <WalletSummary />

        <View className="gap-3">
          <Text className="text-lg text-foreground font-jakarta-bold">Tin đăng</Text>
          <View className="flex-row gap-3">
            <StatTile
              label="Đang hiển thị"
              value={live}
              onPress={() => navigation.navigate('LandlordTabs', { screen: 'PropertiesTab' })}
            />
            <StatTile
              label="Chờ duyệt"
              value={pending}
              onPress={() => navigation.navigate('LandlordTabs', { screen: 'PropertiesTab' })}
            />
            <StatTile
              label="Đã cọc / thuê"
              value={rented}
              onPress={() => navigation.navigate('LandlordTabs', { screen: 'PropertiesTab' })}
            />
          </View>
        </View>

        <View className="gap-3">
          <Text className="text-lg text-foreground font-jakarta-bold">Cần xử lý</Text>
          <View className="flex-row gap-3">
            <StatTile
              label="Đơn cọc chờ xác nhận trả phòng"
              value={depositTodo}
              onPress={() => navigation.navigate('LandlordTabs', { screen: 'OrdersTab' })}
            />
            <StatTile label="Lịch xem chờ phản hồi" value={viewingTodo} onPress={() => navigation.navigate('Viewings')} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  card: { boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)' },
  nums: { fontVariant: ['tabular-nums'] },
});

export default LandlordDashboardScreen;
