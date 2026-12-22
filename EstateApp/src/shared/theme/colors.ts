// Bảng màu lấy theo web (smart-estate-web/src/app/globals.css, chế độ sáng) để 2 bên đồng bộ.
// Trong className dùng tên Tailwind cùng tên (khai báo ở tailwind.config.js):
//   bg-background, text-foreground, bg-card, bg-secondary, text-muted-foreground, border-border...
// File này dành cho chỗ bắt buộc truyền màu bằng prop (icon lucide, StyleSheet, Svg...).
export const COLORS = {
  // ── Tên giống web ──
  background: '#F9F8F6', // nền màn hình (trắng ngà)
  foreground: '#121212', // chữ chính, nút chính
  card: '#FFFFFF',
  secondary: '#EFECE6', // nền phụ: ô chip, thanh trượt
  mutedForeground: '#737373', // chữ phụ
  accent: '#E5E0D8',
  border: '#E5E0D8',
  destructive: '#DC2626',

  // ── Tên cũ đang dùng ở các màn trước — giữ để không vỡ, trỏ về màu web ──
  bg: '#F9F8F6',
  dark: '#121212',
  tabDark: '#1E1E1E', // nền icon tab đang chọn (thanh tab Client)
  surface: '#FFFFFF',
  soft: '#EFECE6',
  muted: '#737373',
  placeholder: '#A3A3A3',
  iconIdle: '#A3A3A3',
  error: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',

  // ── Màu biểu đồ giống web (globals.css --chart-1..4): thanh tỷ lệ tiền ở Ví ──
  chart1: '#121212',
  chart2: '#D9B26F',
  chart3: '#A8A29E',
  chart4: '#E5E0D8',
};

// Tên app hiển thị cạnh logo — đổi tên thương hiệu chỉ cần sửa 1 chỗ
export const APP_NAME = 'SmartEstate';
