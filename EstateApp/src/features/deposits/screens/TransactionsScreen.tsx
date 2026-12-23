import React from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ReceiptText } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { EmptyState, ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { useAsync } from '../../../shared/hooks/useAsync';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { ClientNavProp } from '../../../navigation/types';
import { depositsApi } from '../api/deposits.api';
import { Deposit } from '../types/deposits.types';
import { DEPOSIT_STATUS_LABEL } from '../utils/depositStatus';
import { formatDateTime } from '../utils/formatDateTime';

// Lịch sử giao dịch = các đơn đặt cọc của tôi (GET /deposits/mine), mỗi đơn một thẻ riêng.
// Chỉ tải 1 trang 50 đơn: người thuê hiếm khi có nhiều hơn
const TransactionsScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const { data, loading, refreshing, error, reload, refresh } = useAsync(() => depositsApi.mine(), []);

  // Đơn đang chờ thanh toán → mở lại màn QR để trả tiếp; đơn khác → chi tiết đơn
  const openDeposit = (d: Deposit) => {
    if (d.status === 'PENDING_PAYMENT') navigation.navigate('PaymentQR', { depositId: d.id });
    else navigation.navigate('TransactionDetail', { id: d.id });
  };

  const renderItem = ({ item }: { item: Deposit }) => {
    const status = DEPOSIT_STATUS_LABEL[item.status];
    const Icon = status.icon;
    return (
      // Style đặt ở View bên trong: NativeWind bọc Pressable nên style dạng hàm bị bỏ qua (xem MenuRow).
      // Viền thẻ cùng màu với trạng thái: nhìn lướt là phân biệt được từng giao dịch
      <Pressable onPress={() => openDeposit(item)}>
        {({ pressed }) => (
          <View style={[styles.card, { borderColor: status.color }, pressed && styles.pressed]}>
            <View style={[styles.icon, { backgroundColor: status.bg }]}>
              <Icon size={20} color={status.color} />
            </View>
            <View style={styles.body}>
              <View style={styles.line}>
                <Text style={styles.title} numberOfLines={1}>{item.listingTitle}</Text>
                <Text style={styles.amount}>{formatVndFull(item.amountVnd)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.sub}>{formatDateTime(item.createdAt)}</Text>
                <View style={[styles.badge, { backgroundColor: status.bg }]}>
                  <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScreenHeader title="Lịch sử giao dịch" />
      {loading ? (
        <LoadingView />
      ) : !data ? (
        <ErrorView message={error ?? undefined} onRetry={reload} />
      ) : (
        <FlatList
          data={data.items}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={data.items.length ? styles.list : styles.emptyList}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={COLORS.foreground} />}
          ListEmptyComponent={<EmptyState icon={ReceiptText} title="Bạn chưa có giao dịch nào" description="Các lần đặt cọc của bạn sẽ hiện ở đây." />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  // gap 12 giữa các thẻ: mỗi giao dịch tách hẳn ra
  list: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 12 },
  emptyList: { flexGrow: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.06)',
  },
  pressed: { backgroundColor: COLORS.soft },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 15, color: COLORS.foreground },
  amount: { fontFamily: 'PlusJakartaSans-Bold', fontSize: 15, color: COLORS.foreground },
  sub: { fontFamily: 'PlusJakartaSans-Regular', fontSize: 12, color: COLORS.mutedForeground },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontFamily: 'PlusJakartaSans-Medium', fontSize: 12 },
});

export default TransactionsScreen;
