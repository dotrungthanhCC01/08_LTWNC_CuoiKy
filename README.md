
# 🏢 Real Estate System (Smart Estate)

Hệ sinh thái nền tảng Quản lý & Giao dịch Bất động sản Toàn diện bao gồm Web, Mobile App và Backend Service.

---

## 📂 Cấu Trúc Dự Án (Project Structure)

```text
ltwnc/
├── BE/                  # Backend API Services
├── EstateApp/           # Ứng dụng di động (React Native - iOS & Android)
└── smart-estate-web/    # Ứng dụng Web người dùng & Quản trị (Next.js 16, TypeScript, Tailwind CSS)
```

Kiến trúc web (đồ án LTWNC): **C — Next.js App Router + NestJS REST API**. Backend NestJS (microservice) nằm ở repo
riêng [hoanglv25/Realestate_Microservice](https://github.com/hoanglv25/Realestate_Microservice), clone vào
`BE/Realestate_Microservice`.

---

## 📌 Các Thành Phần (Modules)

### 1. [BE (Backend Service)](./BE/README.md)
- Dịch vụ máy chủ cung cấp REST API, xử lý nghiệp vụ, xác thực và lưu trữ dữ liệu cho Web và Mobile App.

### 2. [EstateApp (Mobile App)](./EstateApp/README.md)
- Ứng dụng di động xây dựng bằng **React Native**.
- Hỗ trợ trải nghiệm tìm kiếm, định vị, đặt lịch và quản lý bất động sản trên thiết bị Android & iOS.

### 3. [smart-estate-web (Web Frontend)](./smart-estate-web/README.md)
- Xây dựng bằng **Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui, TanStack Query, Zustand**.
- Chức năng: tìm kiếm và lọc BĐS, bản đồ Leaflet, so sánh, lưu tin, đặt lịch xem nhà, đặt cọc qua payOS, chat và
  thông báo realtime, khu Chủ trọ (`/landlord`) và khu Quản trị (`/admin`). Giao diện dùng được trên điện thoại và
  máy tính bảng.

---

## 🚀 Bắt Đầu (Getting Started)

Thứ tự chạy: **Backend (Docker) → seed dữ liệu mẫu → Web**.

```powershell
# 0. Lấy mã nguồn (repo này)
git clone https://github.com/dotrungthanhCC01/real-estate.git ltwnc
cd ltwnc

# 1. Backend (repo riêng, clone vào BE/ bên trong thư mục vừa tải)
git clone -b develop https://github.com/hoanglv25/Realestate_Microservice BE/Realestate_Microservice
cd BE/Realestate_Microservice
pnpm install; Copy-Item .env.example .env; pnpm keys:generate
docker compose --env-file .env -f infra/compose/docker-compose.yml --profile dev --profile apps up -d --build

# 2. Seed: xem các lệnh seed:admin / seed:users / seed:listings trong smart-estate-web/README.md

# 3. Web
cd ../../smart-estate-web
cp .env.example .env.local
npm install
npm run dev    # http://localhost:3000
```

Chi tiết từng bước, **tài khoản demo cho từng vai trò** và bảng lệnh: [smart-estate-web/README.md](./smart-estate-web/README.md).
Đối chiếu 8 nhóm yêu cầu kỹ thuật của đề: [smart-estate-web/docs/yeu-cau-ky-thuat.md](./smart-estate-web/docs/yeu-cau-ky-thuat.md).
