/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { SPLASH_MIN_DURATION } from '../src/shared/config/config';

// Đồng hồ giả: tua nhanh qua Splash thay vì chờ thật
jest.useFakeTimers();

test('renders correctly', async () => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });

  // Hết Splash → vào luồng chưa đăng nhập (Onboarding)
  await ReactTestRenderer.act(async () => {
    jest.advanceTimersByTime(SPLASH_MIN_DURATION);
  });

  // Gỡ app để dọn hẹn giờ (slide tự chạy của Onboarding), tránh rò sau khi test xong
  await ReactTestRenderer.act(() => {
    renderer.unmount();
  });
});
