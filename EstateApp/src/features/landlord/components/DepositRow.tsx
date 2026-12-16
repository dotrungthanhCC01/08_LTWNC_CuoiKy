import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import { COLORS } from '../../../shared/theme/colors';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import { Deposit, DepositWithdrawal } from '../types/landlord.types';
import { formatShort, STATUS_META, statusHint } from '../utils/depositLabels';

// Ảnh bìa nhỏ của tin (lỗi / chưa có ảnh → khung xám icon toà nhà, giống ListingImage)
export const ListingThumb = ({ listingId, size = 56 }: { listingId: string; size?: number }) => {
  const listing = useLandlordDepositStore(s => s.listings[listingId]);
  const load = useLandlordDepositStore(s => s.loadListing);
  const [failed, setFailed] = useState(false);
  useEffect(() => load(listingId), [listingId, load]);

  const cover = useMemo(
    () => [...(listing?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url,
    [listing?.images],
  );
  const box = { width: size, height: size };

  if (!cover || failed) {
    return (
      <View style={box} className="items-center justify-center rounded-2xl bg-secondary">
        <Building2 size={size * 0.4} color={COLORS.mutedForeground} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: toDeviceUrl(cover) }}
      onError={() => setFailed(true)}
      style={box}
      className="rounded-2xl bg-secondary"
    />
  );
};

// Chấm màu + nhãn trạng thái (+ dòng phụ "còn 2 ngày", "có thể rút"...)
export const StatusPill = ({ deposit, withdrawals }: { deposit: Deposit; withdrawals: DepositWithdrawal[] }) => {
  const meta = STATUS_META[deposit.status];
  const hint = statusHint(deposit, withdrawals);
  return (
    <View className="flex-row items-center gap-1.5">
      <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      <Text className="text-xs text-muted-foreground font-jakarta">
        {meta.label}
        {hint ? ` · ${hint}` : ''}
      </Text>
    </View>
  );
};

interface DepositRowProps {
  deposit: Deposit;
  withdrawals: DepositWithdrawal[];
  onPress: () => void;
  divider?: boolean;
}

// 1 dòng đơn cọc: ảnh tin, tên tin, người thuê, trạng thái, số tiền
const DepositRow = ({ deposit, withdrawals, onPress, divider }: DepositRowProps) => {
  const tenant = useLandlordDepositStore(s => s.tenants[deposit.tenantId]);
  const loadTenant = useLandlordDepositStore(s => s.loadTenant);
  useEffect(() => loadTenant(deposit.tenantId), [deposit.tenantId, loadTenant]);

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-3.5 py-3.5 active:opacity-70 ${
        divider ? 'border-t border-border' : ''
      }`}
    >
      <ListingThumb listingId={deposit.listingId} />
      <View className="flex-1 gap-1">
        <Text numberOfLines={1} className="text-sm text-foreground font-jakarta-semibold">
          {deposit.listingTitle}
        </Text>
        <Text numberOfLines={1} className="text-xs text-muted-foreground font-jakarta">
          {tenant?.fullName ?? 'Người thuê'}
        </Text>
        <StatusPill deposit={deposit} withdrawals={withdrawals} />
      </View>
      <Text className="text-sm text-foreground font-jakarta-bold">
        {formatShort(deposit.amountVnd)}
      </Text>
    </Pressable>
  );
};

export default DepositRow;
