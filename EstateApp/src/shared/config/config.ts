import { Platform } from 'react-native';
import Config from 'react-native-config';

// Splash hiện tối thiểu bao lâu (ms) để kịp thấy logo
export const SPLASH_MIN_DURATION = 1500;

// Mặc định khi .env không có API_URL. "localhost" trong máy ảo Android là chính máy ảo,
// nên phải dùng 10.0.2.2 (= localhost của máy tính); máy ảo iOS dùng localhost được.
const DEFAULT_API_URL = Platform.select({
  android: 'http://10.0.2.2:8080/api/v1',
  default: 'http://localhost:8080/api/v1',
});

// API Gateway của BE — mọi request của app đều đi qua đây.
// Đổi địa chỉ: sửa API_URL trong .env (dev) hoặc .env.production (APK), xem .env.example
export const API_BASE_URL = (Config.API_URL || DEFAULT_API_URL).replace(
  /\/+$/,
  '',
);

// Tên máy chủ BE nhìn từ thiết bị (vd '10.0.2.2') — dùng đổi URL ảnh "localhost" của BE
export const API_HOST =
  API_BASE_URL.match(/^https?:\/\/([^/:]+)/)?.[1] ?? 'localhost';
