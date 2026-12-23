const { platformSelect } = require('nativewind/theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Màu giống web (smart-estate-web globals.css) → className viết như web:
      // bg-background, text-foreground, bg-card, bg-secondary, text-muted-foreground, border-border
      // Giữ đồng bộ với src/shared/theme/colors.ts
      colors: {
        background: '#F9F8F6',
        foreground: '#121212',
        card: '#FFFFFF',
        primary: { DEFAULT: '#121212', foreground: '#F9F8F6' },
        secondary: { DEFAULT: '#EFECE6', foreground: '#121212' },
        muted: { DEFAULT: '#EFECE6', foreground: '#737373' },
        accent: { DEFAULT: '#E5E0D8', foreground: '#121212' },
        border: '#E5E0D8',
        destructive: '#DC2626',
      },
      fontFamily: {
        // Font có chân (serif) sẵn trong hệ điều hành, dùng cho tiêu đề: className="font-display"
        display: platformSelect({
          ios: 'Georgia',
          android: 'serif',
          default: 'serif',
        }),
        // Plus Jakarta Sans (assets/fonts): mỗi độ đậm là 1 file riêng,
        // dùng class này thay cho font-bold/font-semibold để Android không tự làm đậm giả
        jakarta: 'PlusJakartaSans-Regular',
        'jakarta-medium': 'PlusJakartaSans-Medium',
        'jakarta-semibold': 'PlusJakartaSans-SemiBold',
        'jakarta-bold': 'PlusJakartaSans-Bold',
      },
      // Hiệu ứng vào màn (các màn đăng nhập/đăng ký): className="animate-fade-up"
      // Khối hiện dần (mờ → rõ) và trượt lên 24px trong 0.6s, chậm dần cuối (ease-out).
      // NativeWind tự đổi sang animation trên app. Sửa file này phải chạy Metro --reset-cache.
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out',
      },
    },
  },
  plugins: [],
};
