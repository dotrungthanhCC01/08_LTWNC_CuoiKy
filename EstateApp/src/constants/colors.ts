// Bảng màu dùng chung cho cả app — đổi ở đây, mọi màn hình đổi theo.
// Màu nào dùng trong className thì vẫn viết dạng bg-[#1B181C] như cũ,
// file này dành cho chỗ bắt buộc truyền màu bằng prop (icon lucide, StyleSheet, Svg...)
export const COLORS = {
  bg: '#F6F6F6', // nền màn hình (Login, Register, các màn mới)
  dark: '#1B181C', // chữ đậm, nút chính
  tabDark: '#1E1E1E', // nền icon tab đang chọn
  surface: '#FFFFFF',
  soft: '#F6F5F8', // nền ô tìm kiếm, nút icon nhỏ
  muted: '#8A8A8A', // chữ phụ
  placeholder: '#C3C3C3',
  iconIdle: '#A9A9A9',
  border: '#E5E7EB',
  error: '#E5484D',
  success: '#30A46C',
  warning: '#F5A524',
};

// Tên app hiển thị cạnh logo — đổi tên thương hiệu chỉ cần sửa 1 chỗ
export const APP_NAME = 'EstateApp';
