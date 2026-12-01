"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { BackendUser } from "@/features/auth/api/auth.api";
import { toProperty, type BeListing, type ManagedProperty } from "@/features/listings/api/listings.api";
import { createLocalStore } from "@/features/admin/lib/localStore";
import seed from "@/features/admin/data/reviewQueue.seed.json";

// ─── Người dùng (API thật: GET /admin/users?role=, tối đa 50 dòng/trang) ──────
export type BeRole = "TENANT" | "LANDLORD" | "ADMIN";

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

// ─── Hàng đợi duyệt tin ─────────────────────────────────────────────────────
/**
 * ⚠ BE chưa có API liệt kê tin chờ duyệt (chỉ có POST /admin/listings/:id/approve|reject).
 * Hàng đợi = (a) ảnh chụp các tin chưa duyệt lấy từ BE lúc dựng (reviewQueue.seed.json, id thật)
 *          + (b) tin chủ trọ vừa đăng / sửa trên trình duyệt này (recordForReview).
 * Duyệt / từ chối gọi API THẬT; kết quả lưu lại trong kho để hiện đúng trạng thái.
 */
export interface ReviewOwner {
  id: string;
  fullName: string;
  email: string;
}
export interface ReviewItem {
  listing: ManagedProperty;
  owner: ReviewOwner;
  submittedAt: string;
  decidedAt?: string;
  /** Chủ trọ đã xóa tin (BE trả LISTING_NOT_FOUND) */
  deleted?: boolean;
}

const seedItems = (): Record<string, ReviewItem> =>
  Object.fromEntries(
    (seed as unknown as { listing: BeListing; owner: ReviewOwner }[]).map((s) => [
      s.listing.id,
      { listing: toProperty(s.listing), owner: s.owner, submittedAt: s.listing.updatedAt ?? s.listing.createdAt },
    ]),
  );

export const reviewStore = createLocalStore<Record<string, ReviewItem>>("smart_estate_admin_review_v1", seedItems);
export const useReviewQueue = reviewStore.useStore;

/** Gọi từ form đăng / sửa tin của chủ trọ: tin cần duyệt xuất hiện ngay trong hàng đợi của admin */
export const recordForReview = (listing: ManagedProperty, owner: ReviewOwner) => {
  if (listing.approvalStatus !== "PENDING_REVIEW") return;
  reviewStore.set((q) => ({ ...q, [listing.id]: { listing, owner, submittedAt: new Date().toISOString() } }));
};

const applyDecision = (l: BeListing) =>
  reviewStore.set((q) => {
    const cur = q[l.id];
    if (!cur) return q;
    return {
      ...q,
      [l.id]: {
        ...cur,
        decidedAt: new Date().toISOString(),
        listing: { ...cur.listing, approvalStatus: l.approvalStatus, rejectReason: l.rejectReason ?? undefined, beStatus: l.status },
      },
    };
  });

export const useReviewDecision = () =>
  useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: "approve" | "reject"; reason?: string }) =>
      (await api.post<BeListing>(`/admin/listings/${id}/${action}`, action === "reject" ? { reason } : undefined)).data,
    onSuccess: applyDecision,
  });

/** Tin không còn trên BE (chủ trọ đã xóa) */
export const markDeleted = (id: string) =>
  reviewStore.set((q) => (q[id] && !q[id].deleted ? { ...q, [id]: { ...q[id], deleted: true } } : q));

/** Bỏ hẳn một tin khỏi hàng đợi */
export const dropFromQueue = (id: string) =>
  reviewStore.set((q) => {
    if (!q[id]) return q;
    const next = { ...q };
    delete next[id];
    return next;
  });

/**
 * Đồng bộ hàng đợi theo dữ liệu mới của một chủ trọ (GET /listings/mine trên cùng trình duyệt):
 * cập nhật ảnh (link mới), trạng thái duyệt; tin không còn trong danh sách = đã xóa;
 * tin chờ duyệt chưa có trong hàng đợi thì thêm vào.
 */
export const syncOwnerListings = (owner: ReviewOwner, listings: ManagedProperty[]) =>
  reviewStore.set((q) => {
    const byId = new Map(listings.map((l) => [l.id, l]));
    let changed = false;
    const next = { ...q };
    for (const [id, item] of Object.entries(q)) {
      if (item.owner.id !== owner.id && item.listing.ownerId !== owner.id) continue;
      const fresh = byId.get(id);
      if (!fresh) {
        if (!item.deleted) {
          next[id] = { ...item, deleted: true };
          changed = true;
        }
        continue;
      }
      next[id] = { ...item, deleted: false, listing: { ...fresh, rejectReason: fresh.rejectReason ?? item.listing.rejectReason } };
      changed = true;
    }
    for (const l of listings) {
      if (!q[l.id] && l.approvalStatus === "PENDING_REVIEW") {
        next[l.id] = { listing: l, owner, submittedAt: new Date().toISOString() };
        changed = true;
      }
    }
    return changed ? next : q;
  });

/** Tin đã được duyệt ở nơi khác (BE trả 409 LISTING_ALREADY_REVIEWED) → đánh dấu để rời hàng đợi */
export const markReviewedElsewhere = (id: string) =>
  reviewStore.set((q) =>
    q[id]
      ? { ...q, [id]: { ...q[id], decidedAt: new Date().toISOString(), listing: { ...q[id].listing, approvalStatus: "APPROVED" } } }
      : q,
  );
