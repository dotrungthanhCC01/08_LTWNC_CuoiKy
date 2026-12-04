# Smart Estate Web

Frontend web của hệ thống thuê / mua bán bất động sản Smart Estate (đồ án Lập trình Web nâng cao).
Kiến trúc **C — Next.js App Router + NestJS REST API**: web này chỉ là FE, mọi dữ liệu lấy từ API Gateway của
backend `BE/Realestate_Microservice` (cổng 8080).

## Công nghệ

| Mảng | Thư viện |
| --- | --- |
| Khung | Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict: true`) |
| Giao diện | Tailwind CSS v4, shadcn/ui, lucide-react |
| Dữ liệu từ server | TanStack Query v5 + Axios (tự làm mới access token khi gặp 401) |
| State toàn cục | Zustand (so sánh BĐS, URL danh sách vừa xem, đơn cọc đang chờ thanh toán) |
| State ít thay đổi | React Context (theme, phiên đăng nhập, yêu thích, socket chat) |
| Form | React Hook Form + Zod |
| Bản đồ | Leaflet, react-leaflet (tải động, chỉ chạy ở client) |
| Realtime | socket.io-client (chat, thông báo) |
| Kiểm thử | Vitest + React Testing Library + user-event, coverage v8 |

## Cấu trúc thư mục

```text
src/
├── app/            # Route (App Router): page, layout, loading, error, sitemap.ts, robots.ts, slot @seo
├── proxy.ts        # Next.js 16 "proxy" (middleware): chặn /admin, /landlord theo vai trò
├── components/     # UI dùng chung (ui/ của shadcn, common/: ProtectedRoute, withRole, RouteStatus…)
├── features/       # Mỗi tính năng một thư mục: api/ · components/ · pages/ · lib/ · store/ · types/
├── hooks/          # Custom hook generic dùng chung: useTablePaging<T>, useDebounce<T>
├── layouts/        # Khung trang theo khu (Home, Admin, Landlord, Auth)
├── lib/            # axios (client API + định dạng lỗi), react-query, permissions (RBAC), socket
├── store/          # Context theme
├── test/           # setup Vitest, factory dữ liệu mẫu cho test
└── types/          # Kiểu & type guard dùng chung giữa các tầng
```

## Chạy dự án

1. Chạy backend trước (xem `BE/Realestate_Microservice/README.md`), gồm cả script seed dữ liệu mẫu.
2. Tạo file môi trường rồi điền giá trị:

   ```bash
   cp .env.example .env.local
   ```

3. Cài thư viện và chạy:

   ```bash
   npm install
   npm run dev          # http://localhost:3000
   ```

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` / `npm start` | Build và chạy bản production (đo Lighthouse trên bản này) |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Chạy toàn bộ test (Vitest) |
| `npm run test:coverage` | Test kèm báo cáo coverage (ngưỡng 50%, báo cáo HTML ở `coverage/`) |
| `npm run gen:api` | Sinh lại kiểu TypeScript `src/types/api/*.ts` từ `openapi/*.json` (OpenAPI của BE). Thêm `-- --sync` để chép trước `openapi.json` mới nhất từ BE (chạy `pnpm openapi:export` ở từng service BE trước) |

## Tài khoản demo

Tài khoản demo cho từng vai trò (quản trị, chủ trọ, người thuê) do script seed của backend tạo ra — xem
`BE/Realestate_Microservice/services/identity/src/identity/seed/`.

## Đối chiếu yêu cầu kỹ thuật

Bảng đối chiếu 8 nhóm yêu cầu của đề bài với code (chiến lược render từng trang, ma trận phân quyền, lý do chọn
giải pháp state / pattern, kiểm thử…): [docs/yeu-cau-ky-thuat.md](docs/yeu-cau-ky-thuat.md).
