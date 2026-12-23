import { Tone } from '../../../shared/components/StatusBadge';
import { ViewingStatus } from '../types/viewings.types';

type Label = { label: string; tone: Tone };

export const TENANT_VIEWING_STATUS: Record<ViewingStatus, Label> = {
  REQUESTED: { label: 'Đợi chủ trọ xác nhận', tone: 'warning' },
  CONFIRMED: { label: 'Đã đặt lịch hẹn', tone: 'success' },
  CANCEL_REQUESTED: { label: 'Chờ xác nhận hủy', tone: 'info' },
  DECLINED: { label: 'Chủ trọ từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export const LANDLORD_VIEWING_STATUS: Record<ViewingStatus, Label> = {
  REQUESTED: { label: 'Chờ xác nhận', tone: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'success' },
  CANCEL_REQUESTED: { label: 'Khách yêu cầu hủy', tone: 'info' },
  DECLINED: { label: 'Đã từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export const ACTIVE_VIEWING: ViewingStatus[] = [
  'REQUESTED',
  'CONFIRMED',
  'CANCEL_REQUESTED',
];

export const DECLINE_REASONS = [
  'Phòng hiện đang có khách giữ chỗ / chuẩn bị ký hợp đồng',
  'Chủ trọ bận lịch trong thời gian này, vui lòng nhắn tin để hẹn lại',
  'Phòng đang sửa chữa / bảo trì, chưa thể đón khách xem',
  'Không phù hợp tiêu chí cho thuê',
];
