import React, { useMemo, useState } from 'react';
import {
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
import { ArrowDownLeft, History, Undo2 } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import ReloadButton from '../../../shared/components/ReloadButton';
import InfoSheet from '../../../shared/components/InfoSheet';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { formatDateTime } from '../../deposits/utils/formatDateTime';
import { walletApi } from '../api/wallet.api';
import { WalletTransaction } from '../types/wallet.types';
import { dayTime, formatVnd, monthLabel, shortId } from '../utils/walletMoney';

type Kind = 'DEPOSIT' | 'REFUND';
type Filter = 'ALL' | Kind;
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'DEPOSIT', label: 'Tiền cọc' },
  { key: 'REFUND', label: 'Tiền hoàn' },
];
const KIND_VIEW: Record<
  Kind,
  { label: string; desc: string; Icon: typeof ArrowDownLeft }
> = {
  DEPOSIT: {
    label: 'Nhận tiền cọc',
    desc: 'Admin chuyển tiền cọc của đơn đã giải ngân về tài khoản của bạn',
    Icon: ArrowDownLeft,
  },
  REFUND: {
    label: 'Nhận tiền hoàn',
    desc: 'Người thuê hủy cọc trong 48 giờ — bạn nhận 30% còn lại',
    Icon: Undo2,
  },
};

type Row = WalletTransaction & { kind: Kind };

const WalletHistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const tx = useAsync(() => walletApi.transactions(), []);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selected, setSelected] = useState<Row | null>(null);

  const sections = useMemo(() => {
    const all = tx.data ?? [];
    const refunded = new Set(
      all.filter(t => t.type === 'REFUND_OUT').map(t => t.depositId),
    );
    const rows: Row[] = all
      .filter(t => t.type === 'WITHDRAW_OUT')
      .map(t => ({
        ...t,
        kind: refunded.has(t.depositId)
          ? ('REFUND' as const)
          : ('DEPOSIT' as const),
      }))
      .filter(t => filter === 'ALL' || t.kind === filter);
    const groups = new Map<string, Row[]>();
    for (const t of rows) {
      const key = monthLabel(t.createdAt);
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [tx.data, filter]);

  const view = selected ? KIND_VIEW[selected.kind] : undefined;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader
        title="Lịch sử biến động"
        right={<ReloadButton onPress={tx.refresh} loading={tx.refreshing} />}
      />

      <View className="flex-row gap-2 px-5 pb-2">
        {FILTERS.map(f => {
          const on = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full ${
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
            </Pressable>
          );
        })}
      </View>

      {tx.loading ? (
        <LoadingView />
      ) : tx.error && !tx.data ? (
        <ErrorView message={tx.error} onRetry={tx.reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={t => t.id}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={tx.refreshing}
              onRefresh={tx.refresh}
              tintColor={COLORS.foreground}
            />
          }
          renderSectionHeader={({ section }) => (
            <Text className="mt-4 mb-2 ml-1 text-sm text-muted-foreground font-jakarta-medium">
              {section.title}
            </Text>
          )}
          renderItem={({ item, index, section }) => {
            const { label, Icon } = KIND_VIEW[item.kind];
            return (
              <Animated.View
                entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(
                  400,
                )}
              >
                <Pressable
                  onPress={() => setSelected(item)}
                  className={`px-5 bg-card active:opacity-80 ${
                    index === 0 ? 'rounded-t-3xl' : ''
                  } ${
                    index === section.data.length - 1 ? 'rounded-b-3xl' : ''
                  }`}
                >
                  <View
                    className={`flex-row items-center gap-3 py-4 ${
                      index > 0 ? 'border-t border-border' : ''
                    }`}
                  >
                    <View className="items-center justify-center w-10 h-10 rounded-full bg-green-50">
                      <Icon size={18} color={COLORS.success} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm text-foreground font-jakarta-semibold">
                        {label}
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted-foreground font-jakarta">
                        {dayTime(item.createdAt)}
                        {item.depositId
                          ? ` · Đơn ${shortId(item.depositId)}`
                          : ''}
                      </Text>
                    </View>
                    <Text
                      className="text-sm font-jakarta-bold"
                      style={{ color: COLORS.success }}
                    >
                      +{item.amountVnd.toLocaleString('vi-VN')}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={History}
              title="Chưa có tiền về"
              description="Khi admin chuyển tiền cọc hoặc phần tiền hoàn về tài khoản của bạn, giao dịch sẽ hiện ở đây."
            />
          }
        />
      )}

      <InfoSheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        title={view?.label ?? 'Giao dịch'}
        headline={selected ? `+${formatVnd(selected.amountVnd)}` : undefined}
        rows={
          selected
            ? [
                { label: 'Nội dung', value: view?.desc },
                {
                  label: 'Thời gian',
                  value: formatDateTime(selected.createdAt),
                },
                { label: 'Mã giao dịch', value: shortId(selected.id) },
                {
                  label: 'Đơn cọc',
                  value: selected.depositId
                    ? shortId(selected.depositId)
                    : null,
                },
              ]
            : []
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20 },
});

export default WalletHistoryScreen;
