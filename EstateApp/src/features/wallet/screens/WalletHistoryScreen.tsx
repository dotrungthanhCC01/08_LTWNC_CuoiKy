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
import { ArrowDownLeft, Eye, History } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { useAsync } from '../../../shared/hooks/useAsync';
import { COLORS } from '../../../shared/theme/colors';
import { walletApi } from '../api/wallet.api';
import { WalletTransaction } from '../types/wallet.types';
import { dayTime, monthLabel, shortId, TX_VIEW } from '../utils/walletMoney';

type Filter = 'ALL' | 'IN' | 'TRACK';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'IN', label: 'Tiền về bạn' },
  { key: 'TRACK', label: 'Cọc & hoàn' },
];

// Lịch sử biến động: GET /payments/transactions/mine, chia theo tháng.
// "Tiền về bạn" = admin đã chuyển cho bạn; "Cọc & hoàn" = tiền vào / ra ví trung gian (chưa phải của bạn)
const WalletHistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const tx = useAsync(() => walletApi.transactions(), []);
  const [filter, setFilter] = useState<Filter>('ALL');

  const sections = useMemo(() => {
    const rows = (tx.data ?? []).filter(t => {
      const view = TX_VIEW[t.type];
      if (!view) return false; // loại không liên quan tới chủ trọ
      return filter === 'ALL' || (filter === 'IN' ? view.sign === 1 : view.sign === 0);
    });
    const groups = new Map<string, WalletTransaction[]>();
    for (const t of rows) {
      const key = monthLabel(t.createdAt);
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [tx.data, filter]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title="Lịch sử biến động" />

      <View className="flex-row gap-2 px-5 pb-2">
        {FILTERS.map(f => {
          const on = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full ${on ? 'bg-foreground' : 'bg-card'}`}
            >
              <Text className={`text-sm font-jakarta-medium ${on ? 'text-primary-foreground' : 'text-foreground'}`}>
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
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          refreshControl={
            <RefreshControl refreshing={tx.refreshing} onRefresh={tx.refresh} tintColor={COLORS.foreground} />
          }
          renderSectionHeader={({ section }) => (
            <Text className="mt-4 mb-2 ml-1 text-sm text-muted-foreground font-jakarta-medium">
              {section.title}
            </Text>
          )}
          renderItem={({ item, index, section }) => {
            const view = TX_VIEW[item.type]!;
            const incoming = view.sign === 1;
            const Icon = incoming ? ArrowDownLeft : Eye;
            return (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}>
                <View
                  className={`px-5 bg-card ${index === 0 ? 'rounded-t-3xl' : ''} ${
                    index === section.data.length - 1 ? 'rounded-b-3xl' : ''
                  }`}
                >
                  <View className={`flex-row items-center gap-3 py-4 ${index > 0 ? 'border-t border-border' : ''}`}>
                    <View
                      className={`items-center justify-center w-10 h-10 rounded-full ${
                        incoming ? 'bg-green-50' : 'bg-secondary'
                      }`}
                    >
                      <Icon size={18} color={incoming ? COLORS.success : COLORS.mutedForeground} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm text-foreground font-jakarta-semibold">{view.label}</Text>
                      <Text className="mt-0.5 text-xs text-muted-foreground font-jakarta">
                        {dayTime(item.createdAt)}
                        {item.depositId ? ` · Đơn ${shortId(item.depositId)}` : ''}
                      </Text>
                    </View>
                    <Text
                      className={`text-sm ${incoming ? 'font-jakarta-bold' : 'text-muted-foreground font-jakarta'}`}
                      style={incoming ? { color: COLORS.success } : undefined}
                    >
                      {incoming ? '+' : ''}
                      {item.amountVnd.toLocaleString('vi-VN')}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={History}
              title="Chưa có biến động"
              description="Tiền cọc vào ví trung gian và tiền admin chuyển cho bạn sẽ hiện ở đây."
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20 },
});

export default WalletHistoryScreen;
