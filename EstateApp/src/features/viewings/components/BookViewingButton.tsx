import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';

import { useNavigation } from '@react-navigation/native';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { useAsync } from '../../../shared/hooks/useAsync';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import {
  ListingDetail,
  ListingStatus,
} from '../../listings/types/listing.types';
import { listingsApi } from '../../listings/api/listings.api';
import { viewingsApi } from '../api/viewings.api';
import { ACTIVE_VIEWING, TENANT_VIEWING_STATUS } from '../utils/viewingLabels';
import { appAlert } from '../../../shared/components/AppDialog';

interface BookViewingButtonProps {
  listingId: string;
  listingStatus: ListingStatus;
  className?: string;
  onListingChanged?: (fresh: ListingDetail) => void;
}

const CLOSED_NOTE: Partial<Record<ListingStatus, string>> = {
  HELD: 'Tin đang có người giữ chỗ nên tạm ngừng nhận lịch xem. Bạn quay lại sau ít phút nhé.',
  DEPOSITED: 'Tin đã có người đặt cọc nên tạm ngừng nhận lịch xem.',
  RENTED: 'Tin đã cho thuê, không nhận lịch xem nữa.',
  HIDDEN: 'Tin đang tạm ẩn, không nhận lịch xem.',
};

const NOTES = [
  '• Yêu cầu được gửi tới chủ trọ, chủ trọ sẽ xác nhận hoặc từ chối.',
  '• Lịch xem không có giờ cố định: hai bên tự hẹn giờ qua chat hoặc điện thoại.',
  '• Lịch đã được xác nhận mà muốn hủy thì cần chủ trọ đồng ý.',
  '• Theo dõi trạng thái ở Hồ sơ › Lịch xem nhà.',
].join('\n');

const BookViewingButton = ({
  listingId,
  listingStatus,
  className,
  onListingChanged,
}: BookViewingButtonProps) => {
  const navigation = useNavigation<SharedNavProp>();
  const mine = useAsync(() => viewingsApi.mine(), []);
  const [sending, setSending] = useState(false);

  const current = mine.data?.find(
    v => v.listingId === listingId && ACTIVE_VIEWING.includes(v.status),
  );
  const closedNote = CLOSED_NOTE[listingStatus];
  const openMine = () => navigation.navigate('Viewings');

  const stillAvailable = async () => {
    try {
      const fresh = await listingsApi.detail(listingId);
      if (fresh.status === 'AVAILABLE') return true;
      onListingChanged?.(fresh);
      appAlert(
        'Chưa đặt lịch được',
        CLOSED_NOTE[fresh.status] ?? 'Tin không còn nhận lịch xem.',
      );
      return false;
    } catch {
      return true;
    }
  };

  const send = async () => {
    setSending(true);
    try {
      if (!(await stillAvailable())) return;
      const created = await viewingsApi.request(listingId);
      mine.setData([created, ...(mine.data ?? [])]);
      appAlert(
        'Đã gửi yêu cầu xem nhà',
        'Chủ trọ sẽ phản hồi trong mục Lịch xem nhà của bạn.',
        [
          { text: 'Đóng', style: 'cancel' },
          { text: 'Xem lịch của tôi', onPress: openMine },
        ],
      );
    } catch (e) {
      appAlert('Không gửi được yêu cầu xem nhà', getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const onPress = async () => {
    if (current) {
      appAlert(
        'Bạn đã đặt lịch xem tin này',
        `Trạng thái: ${TENANT_VIEWING_STATUS[current.status].label}.`,
        [
          { text: 'Đóng', style: 'cancel' },
          { text: 'Xem lịch của tôi', onPress: openMine },
        ],
      );
    } else if (closedNote) {
      appAlert('Chưa đặt lịch được', closedNote);
    } else {
      setSending(true);
      const ok = await stillAvailable();
      setSending(false);
      if (!ok) return;
      appAlert('Đặt lịch xem nhà', NOTES, [
        { text: 'Không', style: 'cancel' },
        { text: 'Gửi yêu cầu', onPress: send },
      ]);
    }
  };

  if (!current && closedNote && !mine.loading) return null;

  return (
    <View className="flex-1">
      <PrimaryButton
        title={current ? 'Đã đặt lịch' : 'Đặt lịch xem'}
        variant="light"
        disabled={!current && !!closedNote}
        loading={sending || mine.loading}
        onPress={onPress}
        className={className}
      />
    </View>
  );
};

const SHORT_NOTE: Partial<Record<ListingStatus, string>> = {
  HELD: 'Đang có người giữ chỗ — tạm ngừng nhận lịch xem',
  DEPOSITED: 'Đã có người đặt cọc — tạm ngừng nhận lịch xem',
  RENTED: 'Đã cho thuê — không nhận lịch xem',
  HIDDEN: 'Tin đang tạm ẩn — không nhận lịch xem',
};

export const ViewingClosedNote = ({
  listingStatus,
}: {
  listingStatus: ListingStatus;
}) => {
  const note = SHORT_NOTE[listingStatus];
  if (!note) return null;
  return (
    <View className="flex-row items-center justify-center gap-1.5">
      <CalendarDays size={14} color={COLORS.mutedForeground} />
      <Text className="text-xs text-muted-foreground font-jakarta-medium">
        {note}
      </Text>
    </View>
  );
};

export default BookViewingButton;
