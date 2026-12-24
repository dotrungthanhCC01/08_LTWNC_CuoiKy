# SmartEstate – Ứng dụng di động

App React Native cho nền tảng thuê nhà **SmartEstate**. Có 2 giao diện theo vai trò:

- **Người thuê** (`TENANT`): tìm nhà, xem bản đồ, lưu tin yêu thích, đặt lịch xem nhà, đặt cọc qua payOS, theo dõi giao dịch, hoàn cọc, trả phòng.
- **Chủ trọ** (`LANDLORD`): đăng và quản lý tin, xử lý lịch xem, theo dõi đơn cọc, rút tiền về tài khoản ngân hàng.

Hai vai trò dùng chung đăng nhập, hồ sơ, tin nhắn và thông báo realtime. App gọi cùng BE với web (`BE/Realestate_Microservice`) qua API Gateway.

## Công nghệ

| Mảng | Thư viện |
| --- | --- |
| Nền tảng | React Native 0.87 (New Architecture, Hermes), React 19, TypeScript |
| Giao diện | NativeWind 4 (Tailwind), Reanimated 4, lucide-react-native, font Plus Jakarta Sans |
| Điều hướng | React Navigation 7 (native stack + bottom tabs) |
| Trạng thái | Zustand (store theo feature), hook `useAsync` cho dữ liệu theo màn |
| Mạng | `fetch` qua `shared/api/apiClient`, Socket.IO (chat + thông báo) |
| Bản đồ | Leaflet trong `react-native-webview` (nền ArcGIS, không cần API key) |
| Khác | AsyncStorage (lưu phiên), Google Sign-In, react-native-config (`.env`) |

## Chạy app

Yêu cầu: Node 20+, JDK 17, Android Studio (SDK + máy ảo), và BE đang chạy (`docker compose up` trong `BE/Realestate_Microservice`, gateway ở cổng 8080).

```sh
npm install
cp .env.example .env          # sửa API_URL, GOOGLE_WEB_CLIENT_ID nếu cần
npm start                     # Metro (để chạy suốt)
npm run android               # build + cài lên máy ảo
npm run android:usb           # điện thoại cắm USB (adb reverse cổng 8080)
npm run build:apk             # APK release, đọc .env.production
```

| Biến `.env` | Ý nghĩa |
| --- | --- |
| `API_URL` | Địa chỉ API Gateway có `/api/v1`. Máy ảo Android: `http://10.0.2.2:8080/api/v1` |
| `GOOGLE_WEB_CLIENT_ID` | Client ID loại *Web application*, phải nằm trong `GOOGLE_CLIENT_ID` của BE (BE nhận nhiều ID cách nhau dấu phẩy). Trống thì nút Google báo chưa cấu hình |

Lưu ý:

- Sửa `.env`, font, icon hoặc thư viện native thì phải build lại (`npm run android`). Reload Metro không đủ.
- Class NativeWind mới không ăn thì chạy `npm start -- --reset-cache`.
- Kiểm tra code: `npx tsc --noEmit`, `npm run lint`, `npm test`.

## Chức năng

### Chung

| Chức năng | Màn hình |
| --- | --- |
| Mở app, giới thiệu | `SplashScreen`, `OnboardingScreen` |
| Đăng nhập (email hoặc Google), đăng ký (chọn vai trò) | `LoginScreen`, `RegisterScreen` |
| Xác thực email bằng OTP, gửi lại mã | `VerifyOtpScreen` |
| Quên mật khẩu → OTP → đặt mật khẩu mới | `ForgotPasswordScreen`, `ResetPasswordScreen` |
| Hồ sơ, sửa thông tin, đổi mật khẩu, hỗ trợ / điều khoản | `ProfileScreen`, `EditProfileScreen`, `ChangePasswordScreen`, `AppInfoScreen` |
| Tin nhắn realtime (đang nhập, đã xem, trực tuyến, thẻ tin đăng, kênh hỗ trợ) | `ChatListScreen`, `ChatRoomScreen` |
| Thông báo realtime, bấm mở đúng màn liên quan | `NotificationsScreen`, `NotificationDetailScreen` |
| Lịch xem nhà (người thuê xem và hủy; chủ trọ xác nhận, từ chối, duyệt hủy) | `ViewingsScreen` |

### Người thuê

Thanh tab gồm: Tìm kiếm · Yêu thích · Trang chủ · Bản đồ · Tài khoản.

| Chức năng | Màn hình |
| --- | --- |
| Trang chủ: gợi ý cho bạn, khu vực nổi bật | `HomeScreen` |
| Tìm kiếm có bộ lọc (giá, diện tích, loại, tỉnh/quận, tiện ích) và sắp xếp | `SearchScreen` (`ListingSearchView`) |
| Bản đồ tin đăng, khoanh vùng tỉnh/quận | `MapViewScreen` |
| Chi tiết tin, xem ảnh, bản đồ nhỏ, nhắn chủ trọ, đặt lịch xem | `PropertyDetailScreen`, `ImageGalleryScreen` |
| Tin yêu thích | `FavoritesScreen` |
| Đặt cọc → quét QR payOS → kết quả | `DepositConfirmationScreen`, `PaymentQRScreen`, `PaymentResultScreen` |
| Lịch sử giao dịch, chi tiết, nhận phòng, yêu cầu và xác nhận hoàn cọc | `TransactionsScreen`, `TransactionDetailScreen` |
| Phòng đang thuê, yêu cầu trả phòng | `MyRentalsScreen` |

### Chủ trọ

Thanh tab gồm: Tổng quan · Tin đăng · Đăng tin (nút giữa) · Đơn cọc · Tài khoản.

| Chức năng | Màn hình |
| --- | --- |
| Tổng quan: tiền có thể rút, đã nhận, việc cần xử lý, số tin | `LandlordDashboardScreen` |
| Danh sách tin, đăng tin, sửa tin (ảnh, vị trí trên bản đồ, tiện ích) | `MyPropertiesScreen`, `CreatePropertyScreen`, `EditPropertyScreen` |
| Chi tiết quản lý một tin: trạng thái duyệt, thông tin tin, đơn cọc của tin | `PropertyManagementDetailScreen` |
| Đơn cọc, chi tiết đơn: tiến trình, rút tiền, xem biên lai, xác nhận đã nhận tiền, xác nhận trả phòng | `OrdersScreen`, `OrderDetailScreen` |
| Rút tiền nhiều đơn, lịch sử lệnh rút, lịch sử tiền về | `WithdrawScreen`, `WithdrawalHistoryScreen`, `WalletHistoryScreen` |
| Tài khoản nhận tiền | `BankAccountScreen` |

## Luồng chính

### Đặt cọc (người thuê → chủ trọ)

```text
Chờ thanh toán ──payOS webhook──▶ Chờ nhận phòng (PAID) ──nhận phòng / tự động sau 3 ngày──▶ Đã giải ngân (RELEASED)
      │                                  │                                                        │
   hết 10 phút giữ chỗ          hủy trong 48 giờ: hoàn 70%                         chủ trọ tạo lệnh rút → admin chuyển
                                 (REFUND_REQUESTED → REFUNDED)                      → chủ trọ xác nhận đã nhận tiền
```

- Quá 10 phút mà BE chưa nhận được webhook thì app hiện "Chờ xác nhận", không mở lại mã QR.
- Hoàn cọc: admin chuyển 70% cho người thuê; chủ trọ rút 30% còn lại.
- Lệnh rút bị admin từ chối thì đơn hiện "Lệnh rút bị từ chối" kèm lý do, chủ trọ tạo lại lệnh ở chi tiết đơn.

### Lịch xem

Gửi yêu cầu → chủ trọ xác nhận hoặc từ chối → người thuê có thể xin hủy. Tin đang được giữ chỗ hoặc đã cọc thì không đặt lịch được; app kiểm tra lại trạng thái tin ngay lúc bấm.

### Đăng nhập

`RootNavigator` tự chọn giao diện theo `user.role`. Token tự gắn vào request; gặp 401 thì tự làm mới một lần, làm mới thất bại thì đăng xuất.

## Cấu trúc thư mục

```text
EstateApp/
├── App.tsx                 # Gốc app: ErrorBoundary, RootNavigator, AppDialogHost
├── assets/                 # Ảnh onboarding, logo (brand/), font
├── android/ · ios/         # Dự án native (icon app ở android/app/src/main/res/mipmap-*)
└── src/
    ├── navigation/         # Root / Auth / Client / Landlord navigator, tab, types.ts, useRealtime
    ├── shared/             # Dùng chung: api, components, hooks, theme, utils, realtime, geo, config
    └── features/
        ├── auth/           # Splash, onboarding, đăng nhập, đăng ký, OTP, quên mật khẩu, phiên đăng nhập
        ├── listings/       # Trang chủ, tìm kiếm, bản đồ, chi tiết tin
        ├── favorites/      # Tin yêu thích
        ├── viewings/       # Lịch xem nhà (cả 2 vai trò)
        ├── deposits/       # Đặt cọc, thanh toán, giao dịch, hoàn cọc, phòng đang thuê
        ├── landlord/       # Tổng quan, tin đăng, đăng/sửa tin, đơn cọc
        ├── wallet/         # Rút tiền, lịch sử rút / tiền về, tài khoản ngân hàng
        ├── chat/           # Tin nhắn realtime
        ├── notifications/  # Thông báo realtime
        └── profile/        # Hồ sơ, đổi mật khẩu, thông tin app
```

Mỗi feature chia thành `api/` (gọi BE), `types/` (khớp DTO của BE), `screens/`, `components/`, và khi cần thì `store/`, `utils/`, `hooks/`. Quy tắc viết code và chi tiết từng luồng xem [src/README.md](src/README.md).

## Xử lý lỗi

- **Gọi API** (`shared/api/apiClient.ts`): mọi lỗi được đổi thành `ApiError { message, status, code, details }`.

  | Tình huống | Câu hiển thị |
  | --- | --- |
  | Mất mạng | "Không kết nối được máy chủ…" |
  | Quá 15 giây không phản hồi | "Máy chủ phản hồi quá lâu…" |
  | Lỗi 5xx | "Hệ thống đang gặp sự cố…" |
  | Lỗi 4xx | Câu BE trả về |

- **Hiển thị** (`shared/utils/getErrorMessage.ts`):
  - `getErrorMessage(e)` trả về câu lỗi kèm lỗi từng trường.
  - `formErrorOf(e, map)` đưa lỗi từng trường xuống đúng ô nhập trong form.
- **Giao diện:**
  - Màn tải lỗi hiện `ErrorView` có nút Thử lại.
  - Thao tác lỗi hiện hộp `appAlert`.
  - Lỗi JS khi vẽ giao diện được `AppErrorBoundary` chặn, app không bị tắt ngang.
