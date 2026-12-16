import React, { useCallback, useMemo, useState } from 'react';
import {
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
import { ChevronRight } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { LandlordNavProp } from '../../../navigation/types';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import BankAccountSheet from '../components/BankAccountSheet';
import { useWalletStore } from '../store/useWalletStore';
import { formatVnd, walletSummary } from '../utils/walletMoney';

const Card = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className="px-5 bg-card rounded-[28px]" style={styles.card}>
      {children}
    </View>
  </Animated.View>
);

// 1 dòng: chấm màu + nhãn + số tiền (bấm được nếu có onPress)
const Row = ({
  label,
  value,
  dot,
  onPress,
  divider,
}: {
  label: string;
  value?: string;
  dot?: string;
  onPress?: () => void;
  divider?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    className={`flex-row items-center gap-3 py-4 active:opacity-70 ${divider ? 'border-t border-border' : ''}`}
  >
    {dot ? <View className="w-2 h-2 rounded-full" style={{ backgroundColor: dot }} /> : null}
    <Text className="flex-1 text-sm text-foreground font-jakarta">{label}</Text>
    {value ? <Text className="text-sm text-foreground font-jakarta-semibold">{value}</Text> : null}
    {onPress ? <ChevronRight size={18} color={COLORS.iconIdle} /> : null}
  </Pressable>
);

// Tab "Ví" (chủ trọ) = "Tiền cọc của tôi". Chủ trọ không có API số dư ví (chỉ admin) →
// tính từ đơn cọc + lệnh rút: có thể rút, chờ chốt, chờ admin chuyển, đã nhận.
const WalletScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const { deposits, withdrawals, bank, loaded, loading, error, load } = useWalletStore();

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const [bankOpen, setBankOpen] = useState(false);
  const m = useMemo(() => walletSummary(deposits, withdrawals), [deposits, withdrawals]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <View>
          <Text className="text-2xl text-foreground font-jakarta-bold">Tiền cọc của tôi</Text>
          <Text className="text-sm text-muted-foreground font-jakarta">Admin chuyển khoản khi bạn tạo lệnh rút</Text>
        </View>
        <NotificationBellButton />
      </View>

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: getTabBarSpace(insets.bottom) }]}
          refreshControl={
            <RefreshControl refreshing={loaded && loading} onRefresh={load} tintColor={COLORS.foreground} />
          }
        >
          {/* Có thể rút */}
          <Animated.View entering={FadeInDown.duration(400)}>
            <View className="gap-1 p-6 bg-card rounded-[28px]" style={styles.card}>
              <Text className="text-sm text-muted-foreground font-jakarta">Có thể rút</Text>
              <Text className="mb-4 text-4xl text-foreground font-jakarta-bold">{formatVnd(m.ready)}</Text>
              <PrimaryButton
                title="Rút tiền"
                disabled={m.ready === 0}
                onPress={() => navigation.navigate('Withdraw')}
              />
            </View>
          </Animated.View>

          {/* Tiền đang ở đâu */}
          <Card delay={60}>
            <Row dot={COLORS.warning} label="Chờ chốt đơn" value={formatVnd(m.holding)} />
            <Row
              divider
              dot={COLORS.iconIdle}
              label="Đã tạo lệnh, chờ admin chuyển"
              value={formatVnd(m.pendingOut)}
              onPress={m.pendingOut ? () => navigation.navigate('WithdrawalHistory') : undefined}
            />
            <Row
              divider
              dot={COLORS.foreground}
              label="Admin đã chuyển, chờ bạn xác nhận"
              value={formatVnd(m.awaitingConfirm)}
              onPress={m.awaitingConfirm ? () => navigation.navigate('WithdrawalHistory') : undefined}
            />
            <Row divider dot={COLORS.success} label="Đã nhận về tài khoản" value={formatVnd(m.received)} />
          </Card>

          {/* Lối tắt */}
          <Card delay={120}>
            <Row label="Lịch sử biến động" onPress={() => navigation.navigate('WalletHistory')} />
            <Row divider label="Lệnh rút của tôi" onPress={() => navigation.navigate('WithdrawalHistory')} />
            <Row
              divider
              label="Tài khoản nhận"
              value={bank ? `${bank.bankName} •• ${bank.accountLast4}` : 'Chưa khai'}
              onPress={() => setBankOpen(true)}
            />
          </Card>
        </ScrollView>
      )}
      {bankOpen ? <BankAccountSheet visible onClose={() => setBankOpen(false)} /> : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default WalletScreen;
