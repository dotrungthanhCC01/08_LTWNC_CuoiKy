import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import Money from '../../../shared/components/Money';
import StatusBadge from '../../../shared/components/StatusBadge';
import { COLORS } from '../../../shared/theme/colors';
import { useLandlordDepositStore } from '../store/useLandlordDepositStore';
import { Deposit, DepositWithdrawal } from '../types/landlord.types';
import { dayMonth, statusHint, statusMetaOf } from '../utils/depositLabels';

export const ListingThumb = ({
  listingId,
  size = 60,
}: {
  listingId: string;
  size?: number;
}) => {
  const listing = useLandlordDepositStore(s => s.listings[listingId]);
  const load = useLandlordDepositStore(s => s.loadListing);
  const [failed, setFailed] = useState(false);
  useEffect(() => load(listingId), [listingId, load]);

  const cover = useMemo(
    () =>
      [...(listing?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)[0]
        ?.url,
    [listing?.images],
  );
  const box = { width: size, height: size };

  if (!cover || failed) {
    return (
      <View
        style={box}
        className="items-center justify-center rounded-[18px] bg-secondary"
      >
        <Building2 size={size * 0.38} color={COLORS.mutedForeground} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: toDeviceUrl(cover) }}
      onError={() => setFailed(true)}
      style={box}
      className="rounded-[18px] bg-secondary"
    />
  );
};

export const DepositStatus = ({
  deposit,
  withdrawals,
}: {
  deposit: Deposit;
  withdrawals: DepositWithdrawal[];
}) => {
  const meta = statusMetaOf(deposit, withdrawals);
  const hint = statusHint(deposit, withdrawals);
  return (
    <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
      <StatusBadge label={meta.label} tone={meta.tone} />
      {hint ? (
        <Text className="text-xs text-muted-foreground font-jakarta">
          {hint}
        </Text>
      ) : null}
    </View>
  );
};

interface DepositRowProps {
  deposit: Deposit;
  withdrawals: DepositWithdrawal[];
  onPress: () => void;
  divider?: boolean;
}

const DepositRow = ({
  deposit,
  withdrawals,
  onPress,
  divider,
}: DepositRowProps) => {
  const tenant = useLandlordDepositStore(s => s.tenants[deposit.tenantId]);
  const loadTenant = useLandlordDepositStore(s => s.loadTenant);
  useEffect(() => loadTenant(deposit.tenantId), [deposit.tenantId, loadTenant]);

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-3.5 py-4 active:opacity-70 ${
        divider ? 'border-t border-border' : ''
      }`}
    >
      <ListingThumb listingId={deposit.listingId} />
      <View className="flex-1 gap-1.5">
        <View>
          <View className="flex-row items-center gap-3">
            <Text
              numberOfLines={1}
              className="flex-1 text-[15px] text-foreground font-jakarta-semibold"
            >
              {deposit.listingTitle}
            </Text>
            <Money
              value={deposit.amountVnd}
              className="text-[15px] text-foreground"
            />
          </View>
          <Text
            numberOfLines={1}
            className="mt-0.5 text-xs text-muted-foreground font-jakarta"
          >
            {tenant?.fullName ?? 'Người thuê'} ·{' '}
            {dayMonth(deposit.paidAt ?? deposit.createdAt)}
          </Text>
        </View>
        <DepositStatus deposit={deposit} withdrawals={withdrawals} />
      </View>
    </Pressable>
  );
};

export default DepositRow;
