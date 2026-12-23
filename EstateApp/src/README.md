# Cấu trúc thư mục `src/`

Chia theo **feature**: mỗi chức năng nằm gọn trong một thư mục, mỗi người làm phần của mình thì không đụng tới file của người khác.

```text
src/
├── shared/                 # Dùng chung cho cả app. KHÔNG chứa logic của riêng feature nào
│   ├── api/                # apiClient (fetch, gắn token, tự refresh khi 401, chờ tối đa 15 giây), kiểu response của BE
│   ├── components/         # UI dùng chung: FormField, PrimaryButton, AppDialog (appAlert), InfoSheet, StatusBadge...
│   ├── config/             # API_BASE_URL, hằng số app
│   ├── geo/                # Ranh giới tỉnh/quận cho bản đồ
│   ├── hooks/              # useAsync (gọi API khi mở màn), useCountdown
│   ├── realtime/           # socket.ts: MỘT kết nối Socket.IO (/ws) dùng chung cho chat + thông báo
│   ├── theme/              # COLORS: bảng màu giống web (smart-estate-web/globals.css)
│   └── utils/              # Hàm tiện ích chung (formatPrice, getErrorMessage, formErrorOf)
├── features/
│   └── <feature>/          # auth, listings, favorites, viewings, deposits, landlord, wallet, chat, notifications, profile
│       ├── api/            # <feature>.api.ts: các hàm gọi BE của feature
│       ├── types/          # <feature>.types.ts: kiểu dữ liệu, chép theo DTO bên BE
│       ├── screens/        # Màn hình (đăng ký trong navigation/)
│       ├── components/     # Component chỉ feature này dùng
│       ├── store/          # (nếu cần) zustand store của feature
│       └── utils/          # (nếu cần) validate, helper riêng
└── navigation/             # Các navigator + types.ts (tham số của từng màn)
```

**Mẫu để làm theo:** `features/auth`, đã nối BE hoàn chỉnh.

## Quy tắc

1. **Gọi BE chỉ qua `features/<x>/api/*.api.ts`**, dùng `apiRequest` hoặc `apiRequestPaginated`. Không gọi `fetch` trong màn hình.
   - Token tự gắn vào header, gặp 401 thì tự refresh.
   - Lỗi luôn là `ApiError { message, status, code, details }`: hiển thị `getErrorMessage(error)`, cần xử lý riêng thì so `error.code`.
   - Trong form, dùng `formErrorOf(error, { <trường BE>: <ô nhập> })` để đưa lỗi từng trường của BE xuống đúng ô.
   - Hộp thoại xác nhận / thông báo dùng `appAlert` (`shared/components/AppDialog`), không dùng `Alert.alert`.
2. **Kiểu dữ liệu đặt trong `types/` của feature**, khớp với DTO bên BE.
3. **Feature không import chéo feature khác.** Thứ gì hai feature cùng cần thì chuyển lên `shared/`.
   - Ngoại lệ: được đọc phiên đăng nhập qua `features/auth/store/useAuthStore` và gọi `endSession` trong `features/auth/utils/session`.
   - `listings` và `favorites` dùng của nhau qua component dựng sẵn: thẻ tin dùng `favorites/components/FavoriteButton`, màn Yêu thích dùng `listings/components/MasonryGrid`. Không gọi API của feature kia trực tiếp.
   - Nút tin nhắn / thông báo dùng ở mọi màn qua component dựng sẵn: `chat/components/ChatHeaderButton`, `notifications/components/NotificationBellButton` (đặt trên header, có số chưa đọc), `chat/components/ChatWithOwnerButton` (nhắn chủ nhà ở chi tiết tin).
   - Gọi API khi mở màn thì dùng `shared/hooks/useAsync`. Danh sách có phân trang thì xem `listings/hooks/useListingSearch`.
4. **Màu sắc**: dùng class tailwind theo theme web: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-secondary`, `border-border`, `text-destructive`. Trong `style` thì dùng `COLORS` ở `shared/theme/colors.ts`. Không hard-code mã màu.
5. **Thêm màn mới:**
   - Khai báo tham số trong `navigation/types.ts`.
   - Đăng ký `Stack.Screen` trong navigator tương ứng.
   - Tạo file trong `features/<x>/screens/`.

## Luồng đăng nhập

| Bước | Màn / hàm | Gọi BE |
| --- | --- | --- |
| Đăng ký | `RegisterScreen` | `POST /auth/register` → BE gửi OTP qua email |
| Xác thực | `VerifyOtpScreen` | `POST /auth/verify-otp` → nhận token → `startSession` |
| Đăng nhập | `LoginScreen` | `POST /auth/login` → `startSession` (gọi `GET /auth/me`) |
| Quên mật khẩu | `ForgotPasswordScreen` | `POST /auth/forgot-password` → email chứa link |
| Đặt lại | `ResetPasswordScreen` | `POST /auth/reset-password` (dán link hoặc mã từ email) |
| Mở app | `restoreSession` | Đọc phiên đã lưu (AsyncStorage) rồi `GET /auth/me` |
| Đăng xuất | `endSession` | `POST /auth/logout` rồi xoá phiên |

`RootNavigator` tự chuyển giao diện theo `user.role` (`TENANT` / `LANDLORD`), nên không cần gọi `navigate` sau khi đăng nhập.

## Chat và thông báo (realtime)

`navigation/useRealtime.ts` (gọi trong `RootNavigator`) mở socket khi đăng nhập, đóng và dọn dữ liệu khi đăng xuất, tải lại khi app quay về từ nền.

| Chức năng | Màn / store | Gọi BE | Sự kiện socket |
| --- | --- | --- | --- |
| Thông báo | `NotificationsScreen`, `NotificationDetailScreen`, `useNotificationStore` | `GET /notifications`, `PATCH /notifications/:id/read` | `notification` |
| Danh sách hội thoại | `ChatListScreen`, `useChatStore` | `GET /conversations`, `POST /conversations` (mở hội thoại / kênh hỗ trợ) | `message`, `read`, `presence` |
| Khung chat | `ChatRoomScreen` | `GET`/`POST /conversations/:id/messages`, `POST /conversations/:id/read` | `message`, `typing`, `read`, `presence` |

- Mỗi cặp người thuê – chủ trọ chỉ có 1 hội thoại. Hỏi về tin nào thì tin nhắn đầu tiên kèm một dòng `/properties/<id>`, app và web đều vẽ dòng đó thành thẻ tin đăng.
- Bấm thông báo mở thẳng màn liên quan theo `data.deepLink` của BE (`notifications/utils/notificationMeta.ts` → `targetOf`). Loại nào app chưa có màn thì mở màn Chi tiết thông báo.
