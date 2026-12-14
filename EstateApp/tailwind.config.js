const { platformSelect } = require('nativewind/theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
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
