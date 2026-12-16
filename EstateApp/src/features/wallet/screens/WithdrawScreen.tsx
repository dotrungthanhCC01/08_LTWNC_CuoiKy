import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Landmark, WalletCards } from 'lucide-react-native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { LandlordNavProp, LandlordRoute } from '../../../navigation/types';
import BankAccountSheet from '../components/BankAccountSheet';
import { useWalletStore } from '../store/useWalletStore';
import {
  dayMonth,
  formatVnd,
  ownerShare,
  shortId,
  withdrawableDeposits,
} from '../utils/walletMoney';

// Rút tiền: chọn 1 đơn đã chốt / đã hoàn → POST /withdrawals { depositId }.
// Mỗi lệnh rút gắn với 1 đơn; số tiền + tài khoản nhận do BE lấy (không gửi từ app).
const WithdrawScreen = () => {
  const navigation = useNavigation<LandlordNavProp>();
  const params = useRoute<LandlordRoute<'Withdraw'>>().params;
  const insets = useSafeAreaInsets();
  const { deposits, withdrawals, bank, loaded, loading, error, load, createWithdrawal } = useWalletStore();
  const [selected, setSelected] = useState<string | undefined>(params?.depositId);
  const [bankOpen, setBankOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const options = useMemo(() => withdrawableDeposits(deposits, withdrawals), [deposits, withdrawals]);
  // Chưa chọn (hoặc đơn đã chọn không còn rút được) → chọn đơn đầu tiên
  const chosen = options.find(d => d.id === selected) ?? options[0];

  const submit = async () => {
    if (!chosen) return;
    if (!bank) {
      setBankOpen(true);
      return;
    }
    setSending(true);
    try {
      await createWithdrawal(chosen.id);
      Alert.alert(
        'Đã gửi yêu cầu rút',
        'Admin sẽ chuyển khoản và gửi chứng từ. Bạn theo dõi ở "Lệnh rút của tôi".',
        [{ text: 'OK', onPress: () => navigation.replace('WithdrawalHistory') }],
      );
    } catch (e) {
      Alert.alert('Chưa tạo được lệnh rút', getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const body = () => {
    if (!loaded && loading) return <LoadingView />;
    if (!loaded && error) return <ErrorView message={error} onRetry={load} />;
    if (options.length === 0) {
      return (
        <EmptyState
          icon={WalletCards}
          title="Chưa có đơn nào để rút"
          description="Bạn rút được khi đơn cọc đã chốt (người thuê nhận phòng hoặc hết hạn khiếu nại) hoặc khi người thuê hủy cọc (bạn được giữ 30%)."
          actionLabel="Xem lệnh rút của tôi"
          onAction={() => navigation.navigate('WithdrawalHistory')}
        />
      );
    }

    return (
      <>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text className="mt-2 ml-1 text-sm text-muted-foreground font-jakarta-medium">Chọn đơn</Text>
          <Animated.View entering={FadeInDown.duration(400)}>
            <View className="px-5 bg-card rounded-[28px]" style={styles.card}>
              {options.map((d, i) => {
                const on = d.id === chosen?.id;
                return (
                  <Pressable
                    key={d.id}
                    onPress={() => setSelected(d.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    className={`flex-row items-center gap-3.5 py-4 ${i > 0 ? 'border-t border-border' : ''}`}
                  >
                    <View
                      className={`w-[22px] h-[22px] rounded-full ${on ? 'border-[7px] border-foreground' : 'border-2 border-border'}`}
                    />
                    <View className="flex-1">
                      <Text numberOfLines={1} className="text-sm text-foreground font-jakarta-semibold">
                        {shortId(d.id)} · {d.listingTitle}
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted-foreground font-jakarta">
                        {d.status === 'REFUNDED'
                          ? 'Người thuê hủy cọc · bạn được giữ 30%'
                          : `Đã chốt ${d.releasedAt ? dayMonth(d.releasedAt) : ''}`}
                      </Text>
                    </View>
                    <Text className="text-sm text-foreground font-jakarta-bold">
                      {ownerShare(d).toLocaleString('vi-VN')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          <Text className="mt-4 ml-1 text-sm text-muted-foreground font-jakarta-medium">Chuyển về</Text>
          <Animated.View entering={FadeInDown.delay(60).duration(400)}>
            <Pressable
              onPress={() => setBankOpen(true)}
              className="flex-row items-center gap-3.5 p-5 bg-card rounded-[28px] active:opacity-90"
              style={styles.card}
            >
              <View className="items-center justify-center w-11 h-11 rounded-2xl bg-background">
                <Landmark size={20} color={COLORS.foreground} />
              </View>
              <View className="flex-1">
                <Text className="text-sm text-foreground font-jakarta-semibold">
                  {bank ? `${bank.bankName} •• ${bank.accountLast4}` : 'Chưa có tài khoản nhận'}
                </Text>
                <Text className="mt-0.5 text-xs text-muted-foreground font-jakarta">
                  {bank ? bank.accountHolder : 'Bấm để khai tài khoản ngân hàng'}
                </Text>
              </View>
              <Text className="text-sm text-muted-foreground font-jakarta-medium">{bank ? 'Đổi' : 'Thêm'}</Text>
            </Pressable>
          </Animated.View>
        </ScrollView>

        <View className="px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="flex-row items-baseline justify-between px-1 pb-4">
            <Text className="text-sm text-muted-foreground font-jakarta">Số tiền rút</Text>
            <Text className="text-2xl text-foreground font-jakarta-bold">
              {formatVnd(chosen ? ownerShare(chosen) : 0)}
            </Text>
          </View>
          <PrimaryButton
            title={bank ? 'Gửi yêu cầu rút' : 'Khai tài khoản để rút'}
            loading={sending}
            onPress={submit}
          />
          <Text className="mt-2.5 text-xs text-center text-muted-foreground font-jakarta">
            Admin chuyển khoản và gửi chứng từ, thường trong 1 ngày làm việc
          </Text>
        </View>
      </>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title="Rút tiền" />
      {body()}
      {bankOpen ? <BankAccountSheet visible onClose={() => setBankOpen(false)} /> : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 12, gap: 8 },
  card: { boxShadow: '0px 6px 20px rgba(18, 18, 18, 0.06)' },
});

export default WithdrawScreen;
