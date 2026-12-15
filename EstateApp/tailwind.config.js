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
        momo: 'MomoSignature-Regular',
      },
    },
  },
  plugins: [],
};
