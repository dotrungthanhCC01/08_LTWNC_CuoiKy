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

jest.mock('@sbaiahmed1/react-native-blur', () => ({
  BlurView: 'BlurView',
}));
