"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { Dto } from "@/types/api";
import type { BackendRole, BackendUser } from "@/features/auth/api/auth.api";
import { toProperty, type BeListing, type ManagedProperty } from "@/features/listings/api/listings.api";
import { newIdempotencyKey } from "@/features/rental/api/rental.api";

// ─── Người dùng (API thật: GET /admin/users?role=, tối đa 50 dòng/trang) ──────
export type BeRole = BackendRole;

const fetchAllUsers = async (role?: BeRole) => {
  const all: BackendUser[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await api.get<BackendUser[]>("/admin/users", { params: { page, pageSize: 50, ...(role ? { role } : {}) } });
    all.push(...res.data);
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
};

/** Toàn bộ người dùng (hoặc theo vai trò) — số người dùng hiện nhỏ nên tải hết rồi lọc/phân trang ở client */
export const useAllUsers = (role?: BeRole) =>
  useQuery({ queryKey: ["admin", "users", "all", role ?? "ALL"], queryFn: () => fetchAllUsers(role), staleTime: 60_000 });

/**
 * Khóa / mở khóa tài khoản — POST /admin/users/:id/lock { reason } | /unlock.
 * Khóa: chặn đăng nhập và thu hồi mọi phiên. Mở khóa: về ACTIVE (đã xác minh email) hoặc PENDING_VERIFICATION.
 */
export const useUserLock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: "lock" | "unlock"; reason?: string }) =>
      (await api.post<BackendUser>(`/admin/users/${id}/${action}`, action === "lock" ? { reason } : undefined)).data,
    onSuccess: (updated) => {
      qc.setQueriesData<BackendUser[]>({ queryKey: ["admin", "users", "all"] }, (list) =>
        list?.map((u) => (u.id === updated.id ? updated : u)),
      );
    },
  });
};

/** Khớp BE (`CreateAdminDto`): mật khẩu khởi tạo quản trị viên tối thiểu 12 ký tự */
export const ADMIN_PASSWORD_MIN = 12;

export type CreateAdminInput = Dto<"identity", "CreateAdminDto">;

export type UpdateAdminInput = { id: string } & Dto<"identity", "UpdateAdminDto">;

/**
 * Tạo tài khoản ADMIN mới — POST /admin/users (bắt buộc Idempotency-Key).
 * Chỉ Admin gốc hoặc Super Admin mới được phép gọi. Tài khoản ACTIVE ngay (không cần OTP).
 */
export const useCreateAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateAdminInput) => {
      const phone = input.phone?.trim();
      return (
        await api.post<BackendUser>(
          "/admin/users",
          {
            email: input.email.trim().toLowerCase(),
            fullName: input.fullName.trim(),
            password: input.password,
            ...(phone ? { phone } : {}),
            ...(input.isSuperAdmin !== undefined ? { isSuperAdmin: input.isSuperAdmin } : {}),
          },
          { headers: { "Idempotency-Key": newIdempotencyKey() } },
        )
      ).data;
    },
    onSuccess: (created) => {
      for (const scope of ["ADMIN", "ALL"] as const) {
        qc.setQueryData<BackendUser[]>(["admin", "users", "all", scope], (list) =>
          list ? [created, ...list.filter((u) => u.id !== created.id)] : [created],
        );
      }
      qc.invalidateQueries({ queryKey: ["admin", "users", "all"] });
    },
  });
};

/**
 * Sửa họ tên / số điện thoại / quyền Super Admin của tài khoản ADMIN — PATCH /admin/users/:id.
 * Truyền `phone: null` để xóa số điện thoại; cần ít nhất 1 trường thay đổi.
 */
export const useUpdateAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, fullName, phone, isSuperAdmin }: UpdateAdminInput) => {
      const body: { fullName?: string; phone?: string | null; isSuperAdmin?: boolean } = {};
      if (fullName !== undefined) body.fullName = fullName.trim();
      if (phone !== undefined) body.phone = phone === null ? null : phone.trim();
      if (isSuperAdmin !== undefined) body.isSuperAdmin = isSuperAdmin;
      return (await api.patch<BackendUser>(`/admin/users/${id}`, body)).data;
    },
    onSuccess: (updated) => {
      qc.setQueriesData<BackendUser[]>({ queryKey: ["admin", "users", "all"] }, (list) =>
        list?.map((u) => (u.id === updated.id ? updated : u)),
      );
      qc.invalidateQueries({ queryKey: ["admin", "users", "all"] });
    },
  });
};

/**
 * Xóa mềm tài khoản ADMIN — DELETE /admin/users/:id (204).
 * Chỉ Super Admin được xóa; thu hồi mọi phiên; không tự xóa; còn tối thiểu 1 Super Admin ACTIVE.
 */
export const useDeleteAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/users/${id}`);
      return id;
    },
    onSuccess: (deletedId) => {
      qc.setQueriesData<BackendUser[]>({ queryKey: ["admin", "users", "all"] }, (list) =>
        list?.filter((u) => u.id !== deletedId),
      );
      qc.invalidateQueries({ queryKey: ["admin", "users", "all"] });
    },
  });
};

/** Tin công khai (đã duyệt, đang hiển thị) — GET /listings */
export const usePublicListingStats = () =>
  useQuery({
    queryKey: ["admin", "public-listings"],
    queryFn: async () => {
      const res = await api.get<BeListing[]>("/listings", { params: { page: 1, pageSize: 50 } });
      return { total: res.meta.total ?? res.data.length, items: res.data };
    },
    staleTime: 60_000,
  });

// ─── Duyệt tin (API thật) ───────────────────────────────────────────────────
/**
 * GET /admin/listings?approvalStatus=&page=&pageSize= (tối đa 50/trang): mọi tin chưa xóa kèm trạng thái duyệt.
 * Tải hết các trang (số tin hiện nhỏ) rồi chia tab / tìm kiếm ở client. Ảnh là link presigned có hạn 15 phút
 * → tự tải lại mỗi 10 phút để link luôn còn hạn.
 * Duyệt / từ chối: POST /admin/listings/:id/approve | reject { reason }.
 */
export interface ReviewOwner {
  id: string;
  fullName: string;
  email: string;
}
export interface ReviewItem {
  listing: ManagedProperty;
  owner: ReviewOwner;
  /** Lần cập nhật cuối của tin (gửi duyệt / sửa / được duyệt) */
  submittedAt: string;
}

export const adminListingKeys = { all: ["admin", "listings"] as const };

const fetchAdminListings = async () => {
  const all: BeListing[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await api.get<BeListing[]>("/admin/listings", { params: { page, pageSize: 50 } });
    all.push(...res.data);
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
};

export const useAdminListings = () => {
  const q = useQuery({
    queryKey: adminListingKeys.all,
    queryFn: fetchAdminListings,
    staleTime: 60_000,
    refetchInterval: 10 * 60_000,
    refetchOnWindowFocus: true,
  });
  const users = useAllUsers();
  const byId = new Map((users.data ?? []).map((u) => [u.id, u]));
  const items: ReviewItem[] = (q.data ?? []).map((l) => {
    const o = byId.get(l.ownerId);
    return {
      listing: toProperty(l),
      owner: { id: l.ownerId, fullName: o?.fullName ?? "Chủ trọ", email: o?.email ?? "" },
      submittedAt: l.updatedAt ?? l.createdAt,
    };
  });
  return { ...q, items };
};

/** Số tin đang chờ duyệt (badge sidebar, tổng quan) */
export const usePendingReviewCount = () => {
  const q = useQuery({
    queryKey: [...adminListingKeys.all, "pending-count"],
    queryFn: async () =>
      (await api.get<BeListing[]>("/admin/listings", { params: { approvalStatus: "PENDING_REVIEW", page: 1, pageSize: 1 } })).meta.total ?? 0,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
  return q.data ?? 0;
};

export const useReviewDecision = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: "approve" | "reject"; reason?: string }) =>
      (await api.post<BeListing>(`/admin/listings/${id}/${action}`, action === "reject" ? { reason } : undefined)).data,
    onSuccess: (l) => {
      qc.setQueryData<BeListing[]>(adminListingKeys.all, (list) => list?.map((x) => (x.id === l.id ? { ...x, ...l } : x)));
      qc.invalidateQueries({ queryKey: adminListingKeys.all });
    },
    // Tin đã được duyệt ở nơi khác / đã bị xóa → tải lại để danh sách đúng với BE
    onError: () => qc.invalidateQueries({ queryKey: adminListingKeys.all }),
  });
};
