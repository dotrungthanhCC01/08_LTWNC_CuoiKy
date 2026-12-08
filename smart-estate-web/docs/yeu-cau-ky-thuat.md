# Đối chiếu yêu cầu kỹ thuật — FE web (smart-estate-web)

Tài liệu này đối chiếu 8 nhóm yêu cầu chung của đề bài cuối kỳ với code FE web, để dùng khi viết quyển báo cáo
(mục b, c, d, e). Backend NestJS nằm ở repo riêng [hoanglv25/Realestate_Microservice](https://github.com/hoanglv25/Realestate_Microservice), không thuộc phạm vi tài liệu này.

Kiến trúc: **C — Next.js App Router + NestJS REST API, xác thực bằng JWT do NestJS cấp.**

## 1. TypeScript

| Tiêu chí | Ở đâu |
| --- | --- |
| `strict: true`, không có `any` | `tsconfig.json`; `npm run typecheck` |
| Generic tự viết | `ApiEnvelope<T>` và `api.get<T>()` (`src/lib/axios.ts`), `Paginated<T>`, `Nullable<T>`, `ElementOf<T>` (`src/types/common.ts`), `useTablePaging<T>`, `useDebounce<T>`, `withRole<P>` |
| Utility type | `Partial`, `Pick`, `Omit`, `Record`, `Exclude`, `NonNullable`, `ReturnType` (ví dụ `EditableProfile = Pick<AuthUser, …>`, `PERMISSIONS: Record<Role, …>`) |
| Type guard | `isDefined`, `isOneOf` (`src/types/common.ts`), `isUserRole` (`src/lib/permissions.ts`), `(a): a is BeAmenity` (`features/properties/lib/filters.ts`) |
| Kiểu dùng chung giữa các tầng | **Sinh tự động từ BE, không viết tay.** DTO NestJS (decorator Swagger) → `openapi/<service>.json` → `npm run gen:api` (openapi-typescript) → `src/types/api/<service>.ts`. Các `features/*/api` khai kiểu bằng `Dto<"rental", "DepositDto">` (`src/types/api/index.ts`), rồi dùng chung cho tầng gọi API, hook React Query, store và component. BE đổi DTO → `npm run gen:api -- --sync` → `tsc` báo mọi chỗ web dùng sai. Kiểu sinh ra cũng bắt lệch giữa hai bên, ví dụ trường `string \| null` khai Swagger thiếu `type: String` thì ra `Record<string, never>` và web không biên dịch được. Giữa các service BE dùng `contracts/` (OpenAPI nội bộ + JSON Schema sự kiện, kiểm bằng `pnpm contracts:check`). `ApiEnvelope<T>` bám hợp đồng `{ data, meta }` của gateway |

## 2. Kiến trúc & pattern React

- **Thư mục theo feature:** `src/features/<tính năng>/{api,components,pages,lib,store,types}`.
- **Custom hook generic:** `useTablePaging<T>` (`src/hooks/useTablePaging.ts`) dùng cho mọi bảng có phân trang (đơn cọc, giao dịch, hoàn / rút, bảo trì, thông báo…); `useDebounce<T>` (`src/hooks/useDebounce.ts`) dùng cho ô từ khoá ở trang tìm kiếm.
- **HOC `withRole<P>`** (`src/components/common/withRole.tsx`) bọc `AdminLayout`, `LandlordLayout` trong `app/admin/layout.tsx`, `app/landlord/layout.tsx`.
  - *Lý do chọn HOC:* cùng một logic bảo vệ (đăng nhập + đúng vai trò) phải áp lên nhiều khung trang khác nhau mà không sửa từng component. HOC giữ nguyên kiểu props gốc nhờ generic và chỉ bọc một lớp nên không gặp "wrapper hell". Chia sẻ logic thuần (không bọc UI) thì dùng custom hook.

## 3. Quản lý state

| Loại state | Giải pháp | Ví dụ |
| --- | --- | --- |
| Dữ liệu từ server (cache, refetch, invalidate) | TanStack Query | mọi `use…Query` trong `features/*/api` |
| State toàn cục phía client, đổi thường xuyên, dùng ở nhiều trang | **Zustand** | `useCompareStore` (so sánh BĐS), `useListReturnStore` (persist `sessionStorage`), `usePendingCheckoutStore` (persist `localStorage`, dùng được giữa các tab vì payOS mở tab mới) |
| State ít thay đổi | Context | theme (`store/theme.context.tsx`), phiên đăng nhập (`AuthContext`), socket chat |

*Lý do chọn Zustand thay vì Redux Toolkit:* phần lớn state của ứng dụng là dữ liệu server, đã do React Query lo (cache, loading/error). Phần state client còn lại nhỏ và độc lập: Zustand không cần Provider hay boilerplate, có sẵn middleware `persist`, và selector chỉ re-render đúng phần đang dùng. Action của store là tham chiếu ổn định nên các thẻ BĐS bọc `React.memo` không render lại thừa.

## 4. Hiệu năng

- **Code-splitting:** `next/dynamic` cho trang danh sách / chi tiết BĐS (Leaflet nặng, chỉ chạy ở client, xem `features/properties/pages/ClientPages.tsx`). App Router tự tách chunk theo route.
- **Memo có lý do:**
  - `PropertyGridCard` và `PropertyListCard` bọc `React.memo`. Trước đây rê chuột qua một thẻ làm cả trang thẻ render lại; giờ chỉ 2 thẻ đổi trạng thái hover render lại.
  - Lọc / sắp xếp danh sách dùng `useMemo`.
  - Ô từ khoá dùng `useDebounce`, nên phép lọc chỉ chạy khi người dùng ngừng gõ 300 ms.
- **Danh sách dài:** phân trang ở trang tìm kiếm (6 tin/trang, số trang nằm trên URL) và ở mọi bảng quản trị (`useTablePaging`).
- **Còn phải làm:** chụp Lighthouse trước/sau trên bản production (`npm run build && npm start`, cửa sổ ẩn danh) và chụp React Profiler khi rê chuột qua lưới thẻ BĐS.

## 5. Kiểm thử

`npm test`: 20 file, 58 test case (Vitest + React Testing Library).

| Loại | File |
| --- | --- |
| Unit test hàm nghiệp vụ | `filters`, `labels` (chia 70/30 khi hoàn cọc), `vietqr`, `ledger`, `landlordMoney`, `landlordStats`, `listingRef`, `notificationMeta`, `permissions`, `types/common`, `lib/axios` (định dạng lỗi) |
| Store (tương đương reducer) | `compare.store`, `pendingCheckout`, `listReturn`, `roleCookie` |
| Custom hook | `useTablePaging`, `useDebounce` (fake timers) |
| Component có tương tác (userEvent) | `CompareBar`, `withRole` / `ProtectedRoute` (mock `next/navigation`, `useAuth`) |
| Bất đồng bộ có mock API | `favorites.api` (mock `@/lib/axios`: thành công, lỗi 401, không gọi khi chưa đăng nhập) |

`npm run test:coverage` đo trên thư mục logic chính (`lib`, `hooks`, `types`, `features/*/lib`, `features/*/store`, lớp bảo vệ route). Lần chạy gần nhất đạt khoảng 66% statements / 63% branches, ngưỡng tối thiểu đặt trong `vitest.config.mts` là 50%.

## 6. Xác thực & phân quyền

Có 4 vai trò, tính cả khách chưa đăng nhập. Ma trận nằm trong `src/lib/permissions.ts` (`can(role, action)`).

| Hành động \ Vai trò | guest | user (người thuê) | landlord (chủ trọ) | admin |
| --- | :-: | :-: | :-: | :-: |
| Xem tin | ✓ | ✓ | ✓ | ✓ |
| Nhắn tin | ✕ | ✓ | ✓ | ✓ |
| Yêu thích, đặt lịch xem, đặt cọc, yêu cầu sửa chữa | ✕ | ✓ | ✕ | ✕ |
| Đăng / sửa tin, quản lý lịch xem, rút tiền cọc | ✕ | ✕ | ✓ | ✕ |
| Xử lý yêu cầu sửa chữa | ✕ | ✕ | ✓ | ✓ |
| Duyệt tin, quản lý người dùng, chuyển tiền rút / hoàn | ✕ | ✕ | ✕ | ✓ |
| Vào khu `/landlord` · `/admin` | ✕ | ✕ | `/landlord` | `/admin` |

**Các lớp bảo vệ:**

1. **`src/proxy.ts`** (middleware của Next.js 16) chạy ở server trước khi render `/admin/*`, `/landlord/*`. Chưa đăng nhập thì chuyển sang `/auth/login?next=…`; sai vai trò thì chuyển về trang chủ của vai trò đó. Proxy đọc cookie `se_role` (chỉ chứa vai trò, không chứa token), do `AuthContext` ghi khi đăng nhập và xoá khi đăng xuất.
2. **`withRole` / `ProtectedRoute`** kiểm tra lại ở layout phía client, dựa trên phiên thật (`/auth/me`).
3. **Backend**: `JwtGuard` + `RolesGuard` + `@Roles(...)` trên từng endpoint, kèm kiểm tra quyền sở hữu trong service. Đây là nơi quyết định cuối cùng: sửa tay cookie chỉ mở được khung trang trống, mọi API vẫn trả 401/403.

## 7. Backend & API

Xem repo backend: DTO + `ValidationPipe`, `AllExceptionsFilter` trả lỗi dạng `{ error: { code, message, details }, meta }`, interceptor bọc response và chống gửi trùng. Phía FE, `src/lib/axios.ts` đổi mọi lỗi thành `ApiError` (có `code`, `status`, `details`) và hiển thị lý do theo từng trường.

## 8. Render & SEO

| Trang | Chiến lược | Lý do |
| --- | --- | --- |
| `/` (landing) | SSG | Nội dung giới thiệu tĩnh, cần tải nhanh |
| `/properties/[id]` (chi tiết tin) | **ISR** (`revalidate = 60`, `generateStaticParams` trả `[]`) | Nhiều trang, nội dung đổi định kỳ, cần SEO. Trang tạo ở lần truy cập đầu rồi làm mới nền. `generateMetadata` (title, mô tả, canonical, Open Graph có ảnh tin) và JSON-LD `Offer` + `Accommodation` render ở server |
| `/sitemap.xml` | ISR 1 giờ | Lấy danh sách tin đang hiển thị từ BE |
| `/properties` (tìm kiếm), `/home` | CSR | Kết quả phụ thuộc bộ lọc trên URL và dữ liệu mới nhất; canonical `/properties` |
| Khu `/admin`, `/landlord`, tài khoản, thanh toán, chat | CSR sau đăng nhập, có `noindex` | Không cần SEO, tương tác nhiều, dữ liệu theo người dùng |

- `loading.tsx` và `error.tsx` có cho từng khu `(home)`, `(main)`, `admin`, `landlord`, `auth`; thêm `global-error.tsx`, `not-found.tsx`.
- Metadata API: `metadataBase`, `title.template` (`%s | Smart Estate`), title riêng cho từng trang, `robots.ts`, `sitemap.ts`.
- Vì sao JSON-LD nằm ở slot `app/@seo`: `Providers` ở layout gốc chỉ render ở client (các context đọc `localStorage` ngay khi khởi tạo). Slot `@seo` render ngoài `Providers` nên thẻ `<script type="application/ld+json">` có sẵn trong HTML server trả về.

## Việc còn lại cho nhóm

- [ ] Ảnh Lighthouse trước/sau và ảnh React Profiler (mục 4, đưa vào báo cáo).
- [x] Bảng tài khoản demo từng vai trò + lệnh seed trong README.
- [x] Giao diện dùng được trên điện thoại (390px) và máy tính bảng (768px): đã quét mọi trang của 4 vai trò với dữ liệu thật, không trang nào tràn ngang.
- [x] Repository nộp bài đặt tên theo mẫu: [`-08-_LTWNC_CuoiKy`](https://github.com/dotrungthanhCC01/-08-_LTWNC_CuoiKy).
- [x] Backend nằm ở repo riêng, README hướng dẫn clone cả hai: khi nộp, gửi kèm link repo BE.
- [ ] Trang landing `/` (`src/views/HomePage.tsx`) còn dữ liệu minh hoạ viết cứng (2 dự án mẫu, số liệu "12,500+ BĐS", tên đối tác). Nên thay bằng dữ liệu thật hoặc bỏ đi.
- [ ] (Tuỳ chọn) Đổi `<img>` sang `next/image` để cải thiện LCP/CLS.
