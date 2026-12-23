import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Card from '../../../shared/components/Card';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import ReceiptViewer from '../../../shared/components/ReceiptViewer';
import StatusBadge, { Tone } from '../../../shared/components/StatusBadge';
import { formatVndFull } from '../../../shared/utils/formatPrice';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { depositsApi } from '../api/deposits.api';
import { Refund } from '../types/deposits.types';
import { formatDateTime } from '../utils/formatDateTime';
import { appAlert } from '../../../shared/components/AppDialog';

interface RefundCardProps {
  refund: Refund;
  onChanged: () => void;
}

const metaOf = (r: Refund): { label: string; tone: Tone } => {
  if (r.status === 'REJECTED') return { label: 'Admin từ chối hoàn', tone: 'danger' };
  if (r.status === 'COMPLETED')
    return r.tenantConfirmedAt
      ? { label: 'Đã nhận tiền hoàn', tone: 'success' }
      : { label: 'Admin đã chuyển', tone: 'warning' };
  return { label: 'Chờ admin chuyển tiền', tone: 'info' };
};

const RefundCard = ({ refund: r, onChanged }: RefundCardProps) => {
  const [viewing, setViewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const meta = metaOf(r);
  const awaiting = r.status === 'COMPLETED' && !r.tenantConfirmedAt;

  const confirm = async () => {
    setBusy(true);
    try {
      await depositsApi.confirmRefundReceived(r.id);
      setViewing(false);
      onChanged();
      appAlert('Đã xác nhận', `Bạn đã xác nhận nhận ${formatVndFull(r.amountVnd)} tiền hoàn.`);
    } catch (e) {
      appAlert('Không xác nhận được', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const openOrConfirm = () =>
    r.receiptUrl
      ? setViewing(true)
      : appAlert('Đã nhận được tiền?', `Kiểm tra tài khoản ngân hàng đã nhận ${formatVndFull(r.amountVnd)}.`, [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Đã nhận', onPress: confirm },
        ]);

  return (
    <Card title="Hoàn cọc">
      <View className="gap-2 pb-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-xl text-foreground font-jakarta-bold">{formatVndFull(r.amountVnd)}</Text>
          <StatusBadge label={meta.label} tone={meta.tone} />
        </View>
        <Text className="text-xs text-muted-foreground font-jakarta">
          {r.requesterType === 'SYSTEM' ? 'Hoàn 100% (tiền đến muộn)' : 'Hoàn 70% tiền cọc'} · gửi lúc{' '}
          {formatDateTime(r.createdAt)}
          {r.processedAt ? ` · chuyển lúc ${formatDateTime(r.processedAt)}` : ''}
        </Text>

        {r.status === 'REJECTED' && r.reason ? (
          <Text className="text-sm leading-5 text-foreground font-jakarta">Lý do: {r.reason}</Text>
        ) : null}
        {r.tenantConfirmedAt ? (
          <Text className="text-xs text-muted-foreground font-jakarta">
            Bạn đã xác nhận nhận tiền lúc {formatDateTime(r.tenantConfirmedAt)}
          </Text>
        ) : null}

        {awaiting ? (
          <View className="mt-2">
            <PrimaryButton
              title={r.receiptUrl ? 'Admin đã chuyển · xem bill' : 'Đã nhận được tiền'}
              loading={busy}
              onPress={openOrConfirm}
            />
          </View>
        ) : r.status === 'COMPLETED' && r.receiptUrl ? (
          <View className="mt-2">
            <PrimaryButton variant="light" title="Xem bill" onPress={() => setViewing(true)} />
          </View>
        ) : null}
      </View>

      {r.receiptUrl ? (
        <ReceiptViewer
          visible={viewing}
          url={r.receiptUrl}
          subtitle={`Hoàn ${formatVndFull(r.amountVnd)}${r.processedAt ? ` · ${formatDateTime(r.processedAt)}` : ''}`}
          onClose={() => setViewing(false)}
          onExpired={onChanged}
          footer={
            awaiting ? (
              <View className="gap-2">
                <Text className="text-xs text-center text-muted-foreground font-jakarta">
                  Kiểm tra tài khoản ngân hàng đã nhận {formatVndFull(r.amountVnd)}
                </Text>
                <PrimaryButton title="Đã nhận được tiền" loading={busy} onPress={confirm} />
              </View>
            ) : null
          }
        />
      ) : null}
    </Card>
  );
};

export default RefundCard;
