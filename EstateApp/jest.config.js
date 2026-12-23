module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    // File .css (global.css của NativeWind) do Metro xử lý, Jest không đọc được → thay bằng file rỗng
    '\\.css$': '<rootDir>/__mocks__/styleMock.js',
    // Reanimated 4: bản initializers.native gọi hàm native không có khi test → dùng bản thường
    '^\\./initializers$':
      '<rootDir>/node_modules/react-native-reanimated/src/initializers.ts',
    // lucide bản react-native là file .mjs (Jest không biên dịch) → dùng bản CommonJS khi test
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  // Các thư viện này phát hành code chưa biên dịch (JSX / ESM) → cho Babel biên dịch lại khi test
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native[^/]*|@react-native(-community)?|@react-native-google-signin|@react-navigation|nativewind|react-native-css-interop|lucide-react-native|@sbaiahmed1)/)',
  ],
  setupFiles: ['<rootDir>/jest.setup.js'],
};
