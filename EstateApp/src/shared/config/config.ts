import { Platform } from 'react-native';
import Config from 'react-native-config';

export const SPLASH_MIN_DURATION = 1500;

const DEFAULT_API_URL = Platform.select({
  android: 'http://10.0.2.2:8080/api/v1',
  default: 'http://localhost:8080/api/v1',
});

export const API_BASE_URL = (Config.API_URL || DEFAULT_API_URL).replace(
  /\/+$/,
  '',
);

export const API_HOST =
  API_BASE_URL.match(/^https?:\/\/([^/:]+)/)?.[1] ?? 'localhost';

export const GOOGLE_WEB_CLIENT_ID = Config.GOOGLE_WEB_CLIENT_ID ?? '';
