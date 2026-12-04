/**
 * Kiểu dữ liệu dùng chung BE ↔ web: SINH TỰ ĐỘNG từ OpenAPI của BE, không viết tay.
 *
 * Nguồn sự thật: DTO NestJS của từng service (decorator `@ApiProperty`) → Swagger xuất `openapi.json`
 * → `npm run gen:api` (openapi-typescript) → `src/types/api/<service>.ts`. Các file đó đừng sửa tay.
 * BE đổi DTO thì chạy lại `npm run gen:api -- --sync`; chỗ nào ở web dùng sai, `tsc` báo ngay.
 *
 * Các `features/<x>/api/*.api.ts` khai báo kiểu của mình bằng cách trỏ vào đây (`Dto<"listing", "ListingDto">`),
 * còn kiểu giao diện (vd. `Property`, `ManagedProperty`) do lớp chuyển đổi `beToProperty`… dựng ra.
 */
import type { components as IdentityComponents } from "./identity";
import type { components as ListingComponents } from "./listing";
import type { components as NotificationComponents } from "./notification";
import type { components as PaymentComponents } from "./payment";
import type { components as RentalComponents } from "./rental";

interface ServiceSchemas {
  identity: IdentityComponents["schemas"];
  listing: ListingComponents["schemas"];
  rental: RentalComponents["schemas"];
  payment: PaymentComponents["schemas"];
  notification: NotificationComponents["schemas"];
}

export type ApiService = keyof ServiceSchemas;

/**
 * Một DTO của BE theo tên service + tên schema; tên sai là lỗi biên dịch.
 * Khi viết DTO ở BE: trường `string | null` phải ghi `type: String` trong `@ApiProperty`, nếu không Swagger
 * ghi thành "object" và kiểu sinh ra thành `Record<string, never>`.
 */
export type Dto<S extends ApiService, N extends keyof ServiceSchemas[S]> = ServiceSchemas[S][N];
