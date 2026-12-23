import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import CornerLink from '../../../shared/components/CornerLink';
import Money from '../../../shared/components/Money';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { LandlordNavProp } from '../../../navigation/types';
import { useWalletStore } from '../store/useWalletStore';
import { walletSummary } from '../utils/walletMoney';

const shortVnd = (v: number) =>
  v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr` : v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`;

const WalletSummary = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const deposits = useWalletStore(s => s.deposits);
  const withdrawals = useWalletStore(s => s.withdrawals);
  const m = useMemo(() => walletSummary(deposits, withdrawals), [deposits, withdrawals]);
  const waiting = m.holding + m.pendingOut + m.awaitingConfirm;

  const parts = [
    { key: 'received', label: 'Đã nhận', value: m.received, color: COLORS.chart1 },
    { key: 'ready', label: 'Rút được', value: m.ready, color: COLORS.chart2 },
    { key: 'out', label: 'Chờ admin / bạn xác nhận', value: m.pendingOut + m.awaitingConfirm, color: COLORS.chart3 },
    { key: 'holding', label: 'Chờ giải ngân', value: m.holding, color: COLORS.chart4 },
  ];
  const total = parts.reduce((s, p) => s + p.value, 0);

  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <View className="flex-1 gap-2 p-4 rounded-[22px] bg-foreground">
          <Text className="text-xs text-primary-foreground/70 font-jakarta-medium">Có thể rút ngay</Text>
          <Money value={m.ready} className="text-[22px] leading-[28px] text-primary-foreground" />
        </View>
        <View className="flex-1 gap-2 p-4 rounded-[22px] bg-card" style={styles.card}>
          <Text className="text-xs text-muted-foreground font-jakarta-medium">Đã nhận về tài khoản</Text>
          <Money value={m.received} className="text-[22px] leading-[28px] text-foreground" />
        </View>
      </View>

      <View className="p-5 bg-card rounded-[28px]" style={styles.card}>
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="text-base text-foreground font-jakarta">Tiền cọc của bạn</Text>
            <Text className="text-xs text-muted-foreground font-jakarta">Đang chờ: {shortVnd(waiting)}</Text>
          </View>
          <CornerLink label="Xem lệnh rút" onPress={() => navigation.navigate('WithdrawalHistory')} />
        </View>

        <View className="flex-row h-3 gap-1 mt-4">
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

        <View className="mt-3">
          {[
            { label: 'Chờ giải ngân', value: m.holding, tone: 'bg-sky-50', dot: 'bg-sky-600' },
            { label: 'Đã tạo lệnh, chờ admin chuyển', value: m.pendingOut, tone: 'bg-amber-50', dot: 'bg-amber-600' },
            { label: 'Admin đã chuyển, chờ bạn xác nhận', value: m.awaitingConfirm, tone: 'bg-amber-50', dot: 'bg-amber-600' },
          ].map(r => (
            <View key={r.label} className="flex-row items-center gap-3 py-3 border-t border-border">
              <View className={`items-center justify-center w-6 h-6 rounded-lg ${r.tone}`}>
                <View className={`w-1.5 h-1.5 rounded-full ${r.dot}`} />
              </View>
              <Text className="flex-1 text-sm text-foreground font-jakarta">{r.label}</Text>
              <Money value={r.value} className="text-sm text-foreground" />
            </View>
          ))}
        </View>

        <View className="mt-2">
          <PrimaryButton title="Rút tiền" disabled={m.ready === 0} onPress={() => navigation.navigate('Withdraw')} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)' },
});

export default WalletSummary;
