import { ApiError, ApiErrorDetail } from '../api/apiClient';

const FIELD_LABEL: Record<string, string> = {
  email: 'Email',
  password: 'Mật khẩu',
  newPassword: 'Mật khẩu mới',
  token: 'Mã OTP',
  otp: 'Mã OTP',
  phone: 'Số điện thoại',
  fullName: 'Họ và tên',
  role: 'Vai trò',
  bankName: 'Ngân hàng',
  bankCode: 'Ngân hàng',
  accountNumber: 'Số tài khoản',
  accountHolder: 'Chủ tài khoản',
  listingType: 'Hình thức',
  title: 'Tiêu đề',
  description: 'Mô tả',
  propertyType: 'Loại BĐS',
  priceVnd: 'Giá',
  areaM2: 'Diện tích',
  bedrooms: 'Phòng ngủ',
  bathrooms: 'Phòng tắm',
  address: 'Địa chỉ',
  cityId: 'Tỉnh/Thành',
  districtId: 'Quận/Huyện',
  amenities: 'Tiện ích',
  lat: 'Vị trí',
  lng: 'Vị trí',
  note: 'Lời nhắn',
  reason: 'Lý do',
};

const translateFieldError = (msg: string): string => {
  if (/should not exist/i.test(msg)) return 'máy chủ chưa hỗ trợ trường này';
  if (/must be an email/i.test(msg)) return 'không đúng định dạng email';
  if (/should not be empty|must be a string/i.test(msg)) return 'không được để trống';
  const longer = msg.match(/must be longer than or equal to (\d+)/i);
  if (longer) return `cần tối thiểu ${longer[1]} ký tự`;
  const shorter = msg.match(/must be shorter than or equal to (\d+)/i);
  if (shorter) return `tối đa ${shorter[1]} ký tự`;
  const min = msg.match(/must not be less than (\d+)/i);
  if (min) return `tối thiểu ${min[1]}`;
  const max = msg.match(/must not be greater than (\d+)/i);
  if (max) return `tối đa ${max[1]}`;
  if (/must be (a number|an integer|a positive number)/i.test(msg)) return 'phải là số hợp lệ';
  if (/must be one of|must be a valid enum/i.test(msg)) return 'giá trị không hợp lệ';
  if (/must be a UUID/i.test(msg)) return 'chưa chọn hoặc không hợp lệ';
  return msg;
};

const reasonOf = (d: ApiErrorDetail) => translateFieldError(d.errors[0] ?? 'không hợp lệ');

const withDetails = (title: string, details: ApiErrorDetail[]) => {
  const seen = new Set<string>();
  const lines = details
    .map(d => `${FIELD_LABEL[d.field] ?? d.field}: ${reasonOf(d)}`)
    .filter(line => !seen.has(line) && seen.add(line));
  return lines.length ? `${title}\n${lines.map(l => `• ${l}`).join('\n')}` : title;
};

export const getErrorMessage = (
  error: unknown,
  fallback = 'Có lỗi xảy ra, vui lòng thử lại.',
) => {
  if (error instanceof ApiError && error.message) return withDetails(error.message, error.details);
  if (typeof error === 'string' && error) return error;
  if (__DEV__) console.warn('[error]', error);
  return fallback;
};

export const formErrorOf = <K extends string>(
  error: unknown,
  fieldMap: Partial<Record<string, K>>,
): { fields: Partial<Record<K, string>>; message: string } => {
  if (!(error instanceof ApiError) || !error.details.length) {
    return { fields: {}, message: getErrorMessage(error) };
  }
  const fields: Partial<Record<K, string>> = {};
  const rest: ApiErrorDetail[] = [];
  for (const d of error.details) {
    const key = fieldMap[d.field];
    if (key && !fields[key]) {
      const reason = reasonOf(d);
      fields[key] = reason.charAt(0).toUpperCase() + reason.slice(1);
    } else if (!key) rest.push(d);
  }
  return { fields, message: withDetails(error.message, rest) };
};
