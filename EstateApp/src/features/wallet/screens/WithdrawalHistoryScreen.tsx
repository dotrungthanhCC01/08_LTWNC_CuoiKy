import React, { useEffect } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Banknote } from 'lucide-react-native';
import Money from '../../../shared/components/Money';
import StatusBadge from '../../../shared/components/StatusBadge';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import { EmptyState, ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useNavigation } from '@react-navigation/native';
import { LandlordNavProp } from '../../../navigation/types';
import { useWalletStore } from '../store/useWalletStore';
import { Withdrawal } from '../types/wallet.types';
import { dayMonth, shortId, WITHDRAWAL_STATUS } from '../utils/walletMoney';

const WithdrawalCard = ({ w }: { w: Withdrawal }) => {
  const navigation = useNavigation<LandlordNavProp>();
  const meta = w.ownerConfirmedAt
    ? { label: 'Đã nhận tiền', tone: 'success' as const }
    : w.status === 'COMPLETED'
      ? { label: 'Admin đã chuyển · chờ bạn xác nhận', tone: 'warning' as const }
      : WITHDRAWAL_STATUS[w.status];
  const failed = w.status === 'FAILED';

  return (
    <Pressable onPress={() => navigation.navigate('OrderDetail', { id: w.depositId })} className="active:opacity-90">
      <View className="gap-1.5 p-5 bg-card rounded-[28px]" style={styles.card}>
        <View className="flex-row items-center justify-between gap-3">
          <Money
            value={w.amountVnd}
            className={`text-2xl ${failed ? 'text-muted-foreground line-through' : 'text-foreground'}`}
          />
          <View className="flex-shrink">
            <StatusBadge label={meta.label} tone={meta.tone} />
          </View>
        </View>
        <Text className="text-xs text-muted-foreground font-jakarta">
          Lệnh {shortId(w.id)} · Đơn {shortId(w.depositId)} · {dayMonth(w.createdAt)}
        </Text>
        <Text className="text-xs text-muted-foreground font-jakarta">
          Về {w.bankSnapshot.bankName} •• {w.bankSnapshot.accountLast4}
        </Text>
        {failed && w.reason ? (
          <Text className="mt-1.5 text-sm leading-5 text-destructive font-jakarta">Lý do từ chối: {w.reason}</Text>
        ) : null}
      </View>
    </Pressable>
  );
};

const WithdrawalHistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const { withdrawals, loaded, loading, error, load } = useWalletStore();

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Lệnh rút của tôi"
        right={<ReloadButton onPress={load} loading={loaded && loading} />}
      />
      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <FlatList
          data={withdrawals}
          keyExtractor={w => w.id}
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
          renderItem={({ item, index }) => (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}
            >
              <WithdrawalCard w={item} />
            </Animated.View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Banknote}
              title="Chưa có lệnh rút"
              description="Lệnh rút bạn tạo ở chi tiết đơn cọc sẽ hiện ở đây. Xem biên lai và xác nhận đã nhận tiền ở chi tiết đơn."
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default WithdrawalHistoryScreen;
