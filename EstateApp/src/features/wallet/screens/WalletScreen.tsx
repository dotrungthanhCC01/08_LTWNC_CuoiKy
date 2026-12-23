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
import {
  Banknote,
  ChevronRight,
  History,
  Landmark,
  LucideIcon,
} from 'lucide-react-native';
import CornerLink from '../../../shared/components/CornerLink';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { LandlordNavProp } from '../../../navigation/types';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import BankAccountSheet from '../components/BankAccountSheet';
import { useWalletStore } from '../store/useWalletStore';
import { walletSummary } from '../utils/walletMoney';

const shortVnd = (v: number) =>
  v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr` : v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`;

// Thẻ trắng bo 28 có bóng mờ, trượt lên khi vào màn (giống thẻ ở trang Tổng quan chủ trọ của web)
const Panel = ({ children, delay = 0, className = 'p-5' }: { children: React.ReactNode; delay?: number; className?: string }) => (
  <Animated.View entering={FadeInDown.delay(delay).duration(400)}>
    <View className={`bg-card rounded-[28px] ${className}`} style={styles.card}>
      {children}
    </View>
  </Animated.View>
);

// Dòng menu: ô icon + nhãn + giá trị + mũi tên
const MenuRow = ({
  icon: Icon,
  label,
  value,
  onPress,
  divider,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  onPress: () => void;
  divider?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    className={`flex-row items-center gap-3.5 py-3.5 active:opacity-70 ${divider ? 'border-t border-border' : ''}`}
  >
    <View className="items-center justify-center w-10 h-10 rounded-2xl bg-background">
      <Icon size={18} color={COLORS.foreground} />
    </View>
    <Text className="flex-1 text-[15px] text-foreground font-jakarta-medium">{label}</Text>
    {value ? <Text className="text-sm text-muted-foreground font-jakarta">{value}</Text> : null}
    <ChevronRight size={18} color={COLORS.iconIdle} />
  </Pressable>
);

// Tab "Ví" (chủ trọ) = "Tiền cọc của tôi". Chủ trọ không có API số dư ví (chỉ admin) →
// tính từ đơn cọc + lệnh rút (giống landlordMoney của web). Tiền chỉ về khi admin chuyển khoản tay.
const WalletScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const insets = useSafeAreaInsets();
  const { deposits, withdrawals, bank, loaded, loading, error, load } = useWalletStore();
  const [bankOpen, setBankOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const m = useMemo(() => walletSummary(deposits, withdrawals), [deposits, withdrawals]);
  const waiting = m.holding + m.pendingOut + m.awaitingConfirm;
  // Thanh tỷ lệ: tổng tiền cọc của bạn chia theo nơi nó đang nằm
  const parts = [
    { key: 'received', label: 'Đã nhận', value: m.received, color: COLORS.chart1 },
    { key: 'ready', label: 'Rút được', value: m.ready, color: COLORS.chart2 },
    { key: 'out', label: 'Chờ admin / bạn xác nhận', value: m.pendingOut + m.awaitingConfirm, color: COLORS.chart3 },
    { key: 'holding', label: 'Chờ chốt', value: m.holding, color: COLORS.chart4 },
  ];
  const total = parts.reduce((s, p) => s + p.value, 0);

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
          {/* Có thể rút ngay + thanh tỷ lệ */}
          <Panel>
            <View className="flex-row items-start justify-between">
              <Text className="text-base text-foreground font-jakarta">Có thể rút ngay</Text>
              <CornerLink label="Xem lệnh rút" onPress={() => navigation.navigate('WithdrawalHistory')} />
            </View>
            <View className="pl-3 mt-3 border-l border-border">
              <Money value={m.ready} className="text-[40px] leading-[46px] text-foreground" />
              <Text className="text-xs text-muted-foreground font-jakarta">
                {m.ready > 0
                  ? 'Đơn đã chốt hoặc người thuê hủy cọc — bấm Rút tiền'
                  : 'Chưa có khoản nào đủ điều kiện rút'}
              </Text>
            </View>

            <View className="flex-row h-3 gap-1 mt-5">
              {total > 0 ? (
                parts
                  .filter(p => p.value > 0)
                  .map(p => (
                    <View key={p.key} className="h-full rounded-full" style={{ flex: p.value, backgroundColor: p.color }} />
                  ))
              ) : (
                <View className="flex-1 h-full rounded-full bg-secondary" />
              )}
            </View>
            <View className="flex-row flex-wrap mt-3 gap-x-4 gap-y-1.5">
              {parts.map(p => (
                <View key={p.key} className="flex-row items-center gap-1.5">
                  <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <Text className="text-[11px] text-muted-foreground font-jakarta">
                    {p.label}: {shortVnd(p.value)}
                  </Text>
                </View>
              ))}
            </View>

            <View className="mt-5">
              <PrimaryButton title="Rút tiền" disabled={m.ready === 0} onPress={() => navigation.navigate('Withdraw')} />
            </View>
          </Panel>

          {/* 2 ô: đã nhận / đang chờ */}
          <Animated.View entering={FadeInDown.delay(60).duration(400)}>
            <View className="flex-row gap-3">
              <View className="flex-1 gap-3 p-4 bg-card rounded-[22px]" style={styles.card}>
                <Text className="text-xs text-muted-foreground font-jakarta-medium">Đã nhận về tài khoản</Text>
                <Money value={m.received} className="text-xl text-foreground" />
              </View>
              <Pressable
                onPress={() => navigation.navigate('WithdrawalHistory')}
                className="flex-1 gap-3 p-4 bg-card rounded-[22px] active:opacity-90"
                style={styles.card}
              >
                <Text className="text-xs text-muted-foreground font-jakarta-medium">Đang chờ</Text>
                <Money value={waiting} className="text-xl text-foreground" />
              </Pressable>
            </View>
          </Animated.View>

          {/* Đang chờ: chia nhỏ */}
          <Panel delay={120} className="px-5 py-2">
            {[
              { label: 'Chờ chốt đơn', value: m.holding, tone: 'bg-sky-50', dot: 'bg-sky-600' },
              { label: 'Đã tạo lệnh, chờ admin chuyển', value: m.pendingOut, tone: 'bg-amber-50', dot: 'bg-amber-600' },
              { label: 'Admin đã chuyển, chờ bạn xác nhận', value: m.awaitingConfirm, tone: 'bg-amber-50', dot: 'bg-amber-600' },
            ].map((r, i) => (
              <View
                key={r.label}
                className={`flex-row items-center gap-3 py-3.5 ${i > 0 ? 'border-t border-border' : ''}`}
              >
                <View className={`items-center justify-center w-6 h-6 rounded-lg ${r.tone}`}>
                  <View className={`w-1.5 h-1.5 rounded-full ${r.dot}`} />
                </View>
                <Text className="flex-1 text-sm text-foreground font-jakarta">{r.label}</Text>
                <Money value={r.value} className="text-sm text-foreground" />
              </View>
            ))}
          </Panel>

          {/* Lối tắt */}
          <Panel delay={180} className="px-5 py-1.5">
            <MenuRow icon={History} label="Lịch sử biến động" onPress={() => navigation.navigate('WalletHistory')} />
            <MenuRow
              divider
              icon={Banknote}
              label="Lệnh rút của tôi"
              value={withdrawals.length ? `${withdrawals.length} lệnh` : undefined}
              onPress={() => navigation.navigate('WithdrawalHistory')}
            />
            <MenuRow
              divider
              icon={Landmark}
              label="Tài khoản nhận"
              value={bank ? `${bank.bankName} •• ${bank.accountLast4}` : 'Chưa khai'}
              onPress={() => setBankOpen(true)}
            />
          </Panel>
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
