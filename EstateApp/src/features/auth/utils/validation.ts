// Quy tắc kiểm tra form — khớp ràng buộc của BE (register.dto.ts, verify-otp.dto.ts) và web.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const OTP_LENGTH = 6;
export const OTP_RE = /^\d{6}$/;
// Số điện thoại VN: 10 số, bắt đầu bằng 0 (giống BE)
export const PHONE_RE = /^0\d{9}$/;
// OTP_RESEND_COOLDOWN_SECONDS mặc định của BE
export const OTP_RESEND_COOLDOWN = 60;

// Mỗi hàm trả về câu báo lỗi, hoặc undefined nếu hợp lệ

export const validateEmail = (email: string) => {
  if (!email.trim()) return 'Vui lòng nhập email';
  if (!EMAIL_RE.test(email.trim())) return 'Email không hợp lệ';
  return undefined;
};

export const validatePassword = (password: string) => {
  if (!password) return 'Vui lòng nhập mật khẩu';
  if (password.length < PASSWORD_MIN)
    return `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự`;
  if (password.length > PASSWORD_MAX)
    return `Mật khẩu tối đa ${PASSWORD_MAX} ký tự`;
  return undefined;
};

export const validateConfirm = (password: string, confirm: string) => {
  if (!confirm) return 'Vui lòng nhập lại mật khẩu';
  if (confirm !== password) return 'Mật khẩu nhập lại không khớp';
  return undefined;
};

export const validateFullName = (name: string) => {
  if (!name.trim()) return 'Vui lòng nhập họ và tên';
  if (name.trim().length > 200) return 'Họ tên tối đa 200 ký tự';
  return undefined;
};
