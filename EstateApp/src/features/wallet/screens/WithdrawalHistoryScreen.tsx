import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Banknote } from 'lucide-react-native';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import StatusBadge from '../../../shared/components/StatusBadge';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { useWalletStore } from '../store/useWalletStore';
import { Withdrawal } from '../types/wallet.types';
import { dayMonth, formatVnd, shortId, WITHDRAWAL_STATUS } from '../utils/walletMoney';

// Lệnh rút của tôi: GET /withdrawals/mine.
// Admin đã chuyển → xem chứng từ (receiptUrl, link tạm ~15 phút) + bấm "Đã nhận tiền" (POST .../confirm-received)
const WithdrawalCard = ({ w }: { w: Withdrawal }) => {
  const confirmReceived = useWalletStore(s => s.confirmReceived);
  const load = useWalletStore(s => s.load);
  const [busy, setBusy] = useState(false);
  const meta = w.ownerConfirmedAt
    ? { label: 'Đã nhận tiền', tone: 'success' as const }
    : WITHDRAWAL_STATUS[w.status];
  const failed = w.status === 'FAILED';
  const awaiting = w.status === 'COMPLETED' && !w.ownerConfirmedAt;

  const confirm = () =>
    Alert.alert('Đã nhận được tiền?', `Bạn xác nhận đã nhận ${formatVnd(w.amountVnd)} vào tài khoản.`, [
      { text: 'Chưa', style: 'cancel' },
      {
        text: 'Đã nhận',
        onPress: async () => {
          setBusy(true);
          try {
            await confirmReceived(w.id);
          } catch (e) {
            Alert.alert('Chưa xác nhận được', getErrorMessage(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  // Link chứng từ hết hạn sau ~15 phút: lỗi thì tải lại danh sách để lấy link mới
  const openReceipt = () =>
    w.receiptUrl
      ? Linking.openURL(w.receiptUrl).catch(() => load())
      : Alert.alert('Chưa có chứng từ', 'Kéo xuống để tải lại danh sách.');

  return (
    <View className="gap-1.5 p-5 bg-card rounded-[28px]" style={styles.card}>
      <View className="flex-row items-center justify-between">
        <Money
          value={w.amountVnd}
          className={`text-2xl ${failed ? 'text-muted-foreground line-through' : 'text-foreground'}`}
        />
        <StatusBadge label={meta.label} tone={meta.tone} />
      </View>
      <Text className="text-xs text-muted-foreground font-jakarta">
        Lệnh {shortId(w.id)} · Đơn {shortId(w.depositId)} · {dayMonth(w.createdAt)}
      </Text>
      <Text className="text-xs text-muted-foreground font-jakarta">
        Về {w.bankSnapshot.bankName} •• {w.bankSnapshot.accountLast4}
      </Text>
      {failed && w.reason ? (
        <Text className="mt-1.5 text-sm leading-5 text-foreground font-jakarta">
          {w.reason}. Sửa tài khoản rồi tạo lệnh mới.
        </Text>
      ) : null}
      {/* Chờ xác nhận: 2 nút chia đôi; đã xác nhận: chỉ 1 nút chiếm hết chiều ngang (chia flex 1 nút bị cắt chữ) */}
      {awaiting ? (
        <View className="flex-row gap-2 mt-3">
          <View style={styles.half}>
            <PrimaryButton variant="light" title="Biên lai" onPress={openReceipt} />
          </View>
          <View style={styles.half}>
            <PrimaryButton title="Đã nhận tiền" loading={busy} onPress={confirm} />
          </View>
        </View>
      ) : w.status === 'COMPLETED' ? (
        <View className="mt-3">
          <PrimaryButton variant="light" title="Xem biên lai" onPress={openReceipt} />
        </View>
      ) : null}
    </View>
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
      <ScreenHeader title="Lệnh rút của tôi" />
      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <FlatList
          data={withdrawals}
          keyExtractor={w => w.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          refreshControl={
            <RefreshControl refreshing={loaded && loading} onRefresh={load} tintColor={COLORS.foreground} />
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}>
              <WithdrawalCard w={item} />
            </Animated.View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Banknote}
              title="Chưa có lệnh rút"
              description="Khi đơn cọc được chốt, bạn tạo lệnh rút ở tab Ví để admin chuyển tiền về tài khoản."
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
  half: { flex: 1 },
});

export default WithdrawalHistoryScreen;
