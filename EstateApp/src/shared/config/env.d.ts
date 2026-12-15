// Khai báo kiểu cho các biến trong .env (react-native-config) — thêm biến mới thì khai báo ở đây
export {};

declare module 'react-native-config' {
  interface NativeConfig {
    API_URL?: string;
  }
}
