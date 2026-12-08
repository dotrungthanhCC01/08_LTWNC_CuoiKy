# Smart Estate Web

Frontend web của hệ thống thuê / mua bán bất động sản Smart Estate — đồ án cuối kỳ Lập trình Web nâng cao, nhóm 08.

- Kiến trúc: **C — Next.js App Router + NestJS REST API**
- Backend: [hoanglv25/Realestate_Microservice](https://github.com/hoanglv25/Realestate_Microservice) (API Gateway cổng 8080)

## Công nghệ

| Mảng | Thư viện |
| --- | --- |
| Khung | Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict: true`) |
| Giao diện | Tailwind CSS v4, shadcn/ui, lucide-react |
| Dữ liệu từ server | TanStack Query v5 + Axios (tự làm mới access token khi gặp 401) |
| State toàn cục | Zustand (so sánh BĐS, URL danh sách vừa xem, đơn cọc đang chờ thanh toán) |
| State ít thay đổi | React Context (theme, phiên đăng nhập, yêu thích, socket chat) |
| Form | State React + kiểm tra phía client; server kiểm tra lại bằng DTO + `ValidationPipe` (NestJS) |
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

Cần: Node.js 22+, npm, pnpm ≥ 10 (`corepack enable`), Docker Desktop, Git.

### 0. Lấy mã nguồn

```powershell
mkdir LTWNC; cd LTWNC
git clone https://github.com/dotrungthanhCC01/-08-_LTWNC_CuoiKy.git 08_LTWNC_CuoiKy
git clone -b develop https://github.com/hoanglv25/Realestate_Microservice
```

```text
LTWNC/
├── 08_LTWNC_CuoiKy/            # web (repo này)
└── Realestate_Microservice/    # backend
```

### 1. Backend

```powershell
cd Realestate_Microservice
pnpm install
Copy-Item .env.example .env      # điền khóa thật nếu cần: R2 (S3_*), SMTP, payOS, Google
pnpm keys:generate               # sinh cặp khóa JWT vào secrets/
docker compose --env-file .env -f infra/compose/docker-compose.yml --profile dev --profile apps up -d --build
curl http://127.0.0.1:8080/health
```

### 2. Dữ liệu mẫu (seed)

Chạy trong `Realestate_Microservice` sau khi các container đã lên:

```powershell
$env:SEED_ADMIN_EMAIL='admin@smartestate.vn'
$env:SEED_ADMIN_PASSWORD='<mật khẩu quản trị, ≥ 12 ký tự>'
pnpm --filter @realestate/identity seed:admin

$env:SEED_USER_PASSWORD='<mật khẩu chung cho chủ trọ và người thuê, ≥ 12 ký tự>'
pnpm --filter @realestate/identity seed:users     # 3 chủ trọ + 5 người thuê
pnpm --filter @realestate/listing seed:listings   # 30 tin ở Hà Nội của 3 chủ trọ trên
```

Chạy lại nhiều lần không tạo dữ liệu trùng.

### 3. Web

```bash
cd ../08_LTWNC_CuoiKy
cp .env.example .env.local     # mặc định đã trỏ tới http://localhost:8080/api/v1
npm install
npm run dev                    # http://localhost:3000
```

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run build` / `npm start` | Build và chạy bản production (đo Lighthouse trên bản này) |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Chạy toàn bộ test (Vitest) |
| `npm run test:coverage` | Test kèm báo cáo coverage (ngưỡng 50%, báo cáo HTML ở `coverage/`) |
| `npm run gen:api` | Sinh kiểu TypeScript `src/types/api/*.ts` từ OpenAPI của BE (`openapi/*.json`); `-- --sync` chép bản mới nhất từ BE trước |

> **Windows:** chạy `npm test` khi đường dẫn có ổ đĩa viết hoa (`D:\...`); với `d:\...` Vitest báo `failed to find the current suite`.

## Tài khoản demo

Mật khẩu là giá trị đã đặt cho `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD` ở bước seed.

| Vai trò | Email | Vào trang | Có sẵn dữ liệu |
| --- | --- | --- | --- |
| Khách (chưa đăng nhập) | — | `/`, `/properties` | Xem, tìm, lọc, xem chi tiết tin |
| Người thuê | `tenant1@seed.realestate.local` … `tenant5@…` | `/home` | Lưu tin, đặt lịch xem, đặt cọc, chat |
| Chủ trọ | `landlord1@seed.realestate.local` … `landlord3@…` | `/landlord` | Mỗi chủ trọ có sẵn tin đăng từ `seed:listings` |
| Quản trị | email đặt ở `SEED_ADMIN_EMAIL` (gợi ý `admin@smartestate.vn`) | `/admin` | Duyệt tin, quản lý tài khoản, đặt cọc |

Tài khoản người thuê / chủ trọ mới: đăng ký tại `/auth/register` (xác thực OTP qua email).

## Đối chiếu yêu cầu kỹ thuật

[docs/yeu-cau-ky-thuat.md](docs/yeu-cau-ky-thuat.md): đối chiếu 8 nhóm yêu cầu của đề với code.
