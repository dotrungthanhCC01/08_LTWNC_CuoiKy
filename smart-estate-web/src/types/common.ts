/**
 * Kiểu dùng chung giữa các tầng FE: api (gọi BE) → hook (React Query / store) → component.
 * Hình dạng response bám theo hợp đồng của BE (gateway trả `{ data, meta }`, xem `ApiEnvelope<T>` ở lib/axios).
 */

/** Một trang dữ liệu đã bóc khỏi envelope của BE */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** Cho phép mọi trường nhận thêm `null` (dữ liệu BE chưa khai báo) */
export type Nullable<T> = { [K in keyof T]: T[K] | null };

/** Lấy kiểu phần tử của một mảng */
export type ElementOf<T> = T extends readonly (infer E)[] ? E : never;

/** Type guard: loại bỏ `null` / `undefined` khỏi mảng mà vẫn giữ đúng kiểu, vd. `ids.filter(isDefined)` */
export const isDefined = <T>(value: T | null | undefined): value is T => value !== null && value !== undefined;

/** Type guard: giá trị là một trong các chuỗi cho trước (dùng cho dữ liệu đọc từ URL / cookie / storage) */
export const isOneOf = <const T extends string>(options: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (options as readonly string[]).includes(value);
