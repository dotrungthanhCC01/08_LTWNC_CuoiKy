/**
 * ⚠ DỮ LIỆU MẪU — Quản lý nhân viên (tài khoản role ADMIN).
 *
 * BE chỉ có GET /admin/users?role=ADMIN (đọc thật). Chưa có API tạo / sửa / xóa tài khoản ADMIN
 * (BR-01: tài khoản ADMIN tạo bằng script seed). Thêm / sửa / xóa ở đây lưu tạm trên trình duyệt;
 * nhân viên thêm mới CHƯA đăng nhập được cho tới khi BE có API.
 */
import { createLocalStore } from "./localStore";

export type StaffPosition = "SUPER_ADMIN" | "MODERATOR" | "ACCOUNTANT" | "SUPPORT";

export const POSITION_LABEL: Record<StaffPosition, string> = {
  SUPER_ADMIN: "Quản trị hệ thống",
  MODERATOR: "Kiểm duyệt tin đăng",
  ACCOUNTANT: "Kế toán · đặt cọc",
  SUPPORT: "Chăm sóc khách hàng",
};
export const POSITION_DESC: Record<StaffPosition, string> = {
  SUPER_ADMIN: "Toàn quyền trang quản trị",
  MODERATOR: "Duyệt / từ chối tin đăng",
  ACCOUNTANT: "Bàn giao đơn, hoàn tiền, rút tiền",
  SUPPORT: "Xem người dùng, hỗ trợ khách",
};

export interface Staff {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  position: StaffPosition;
  active: boolean;
  createdAt: string;
  /** api = tài khoản thật từ BE; local = thêm trên trình duyệt (mock) */
  source: "api" | "local";
}

interface StaffState {
  added: Staff[];
  edits: Record<string, Partial<Staff>>;
  deleted: string[];
}

export const staffStore = createLocalStore<StaffState>("smart_estate_admin_staff_v1", () => ({ added: [], edits: {}, deleted: [] }));
export const useStaffState = staffStore.useStore;

/** Gộp tài khoản ADMIN thật với thay đổi lưu tạm */
export const mergeStaff = (apiAdmins: { id: string; fullName: string; email: string; createdAt: string }[], s: StaffState): Staff[] =>
  [
    ...apiAdmins.map<Staff>((u) => ({ id: u.id, fullName: u.fullName, email: u.email, createdAt: u.createdAt, position: "SUPER_ADMIN", active: true, source: "api" })),
    ...s.added,
  ]
    .filter((x) => !s.deleted.includes(x.id))
    .map((x) => ({ ...x, ...s.edits[x.id] }));

export const addStaff = (input: Omit<Staff, "id" | "createdAt" | "source" | "active">) =>
  staffStore.set((s) => ({
    ...s,
    added: [...s.added, { ...input, id: `local-${Date.now().toString(36)}`, createdAt: new Date().toISOString(), source: "local", active: true }],
  }));

export const editStaff = (id: string, patch: Partial<Staff>) =>
  staffStore.set((s) =>
    id.startsWith("local-")
      ? { ...s, added: s.added.map((x) => (x.id === id ? { ...x, ...patch } : x)) }
      : { ...s, edits: { ...s.edits, [id]: { ...s.edits[id], ...patch } } },
  );

export const deleteStaff = (id: string) =>
  staffStore.set((s) => (id.startsWith("local-") ? { ...s, added: s.added.filter((x) => x.id !== id) } : { ...s, deleted: [...s.deleted, id] }));
