/* eslint-env jest */
// Giả lập các module native để test chạy được trên Node (không có máy ảo)
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

// Đăng nhập Google: dùng bản giả lập thư viện tự cung cấp
require('./node_modules/@react-native-google-signin/google-signin/jest/build/jest/setup');

jest.mock('@sbaiahmed1/react-native-blur', () => ({
  BlurView: 'BlurView',
}));

// AsyncStorage: lưu tạm trong bộ nhớ khi chạy test
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: async key => store.get(key) ?? null,
      setItem: async (key, value) => {
        store.set(key, value);
      },
      removeItem: async key => {
        store.delete(key);
      },
    },
  };
});

// react-native-config: test không có .env → dùng địa chỉ mặc định trong config.ts
jest.mock('react-native-config', () => ({ __esModule: true, default: {} }));

// react-native-webview (bản đồ): không có native khi test
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
