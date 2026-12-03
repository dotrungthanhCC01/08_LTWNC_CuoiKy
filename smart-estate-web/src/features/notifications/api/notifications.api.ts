"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { API_URL, api, tokenStorage } from "@/lib/axios";
import type { UserRole } from "@/features/auth/types/auth.types";
import type { Dto } from "@/types/api";

/**
 * Thông báo thật từ notification service (RE.NOTIFICATION):
 * - GET  /notifications?unread=&page=&pageSize=  — của tôi (ADMIN thấy thêm thông báo gửi quản trị viên), mới nhất trước
 * - PATCH /notifications/:id/read                 — đánh dấu đã đọc (gọi lại vẫn 200)
 * - WebSocket Socket.IO path /ws (qua gateway), auth.token = access token, sự kiện "notification" khi có tin mới
 */
/** Sinh từ OpenAPI (src/types/api). `data`: id liên quan + deepLink (đường dẫn theo BE, đổi sang route web bằng `notificationHref`) */
export type AppNotification = Dto<"notification", "NotificationDto">;

const PAGE_SIZE = 30;
export const notificationKeys = { list: ["notifications", "list"] as const };

export const useNotifications = (enabled = true) =>
  useQuery({
    queryKey: notificationKeys.list,
    queryFn: async () => (await api.get<AppNotification[]>("/notifications", { params: { page: 1, pageSize: PAGE_SIZE } })).data,
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

const setRead = (list: AppNotification[] | undefined, ids: Set<string>, at: string) =>
  list?.map((n) => (ids.has(n.id) && !n.readAt ? { ...n, readAt: at } : n));

/** Đánh dấu đã đọc một hoặc nhiều thông báo (BE chỉ có route từng cái → gọi song song), cập nhật giao diện ngay */
export const useMarkNotificationsRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => api.patch<AppNotification>(`/notifications/${id}/read`)));
    },
    onMutate: (ids) => {
      const prev = qc.getQueryData<AppNotification[]>(notificationKeys.list);
      qc.setQueryData(notificationKeys.list, setRead(prev, new Set(ids), new Date().toISOString()));
      return { prev };
    },
    onError: (_e, _ids, ctx) => ctx?.prev && qc.setQueryData(notificationKeys.list, ctx.prev),
  });
};

// ─── WebSocket: một kết nối dùng chung cho cả trang ─────────────────────────
let socket: Socket | null = null;
let users = 0;
const listeners = new Set<(n: AppNotification) => void>();

const connect = () => {
  if (socket) return socket;
  const origin = new URL(API_URL).origin; // gateway: http://localhost:8080 → /ws
  socket = io(origin, {
    path: "/ws",
    transports: ["websocket"],
    // Hàm: mỗi lần kết nối lại lấy access token mới nhất (sau khi làm mới token)
    auth: (cb) => cb({ token: tokenStorage.getAccess() ?? "" }),
    reconnectionDelayMax: 10_000,
  });
  socket.on("notification", (n: AppNotification) => listeners.forEach((l) => l(n)));
  return socket;
};

/** Nghe thông báo mới qua WebSocket: thêm vào đầu danh sách (không gọi lại API) */
export const useNotificationSocket = (enabled: boolean, onNew?: (n: AppNotification) => void) => {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const listener = (n: AppNotification) => {
      qc.setQueryData<AppNotification[]>(notificationKeys.list, (list) => (list?.some((x) => x.id === n.id) ? list : [n, ...(list ?? [])]));
      if (n.type.startsWith("MAINTENANCE_")) {
        void qc.invalidateQueries({ queryKey: ["maintenance"] });
      }
      if (n.type.startsWith("VIEWING_")) {
        void qc.invalidateQueries({ queryKey: ["rental", "viewings"] });
      }
      // Đơn cọc / hoàn / rút / trả phòng đổi → số "cần xử lý" trên menu cập nhật ngay
      if (/^(DEPOSIT_|REFUND_|WITHDRAW|MOVE|LISTING_DEPOSITED|LATE_PAYMENT)/.test(n.type)) {
        void qc.invalidateQueries({ queryKey: ["rental", "deposits"] });
        void qc.invalidateQueries({ queryKey: ["rental", "admin", "deposits"] });
        void qc.invalidateQueries({ queryKey: ["payments"] });
      }
      onNew?.(n);
    };
    listeners.add(listener);
    users++;
    connect();
    return () => {
      listeners.delete(listener);
      users--;
      if (users === 0 && socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, [enabled, qc, onNew]);
};

/**
 * `deepLink` của BE (/deposits/:id, /viewings/:id, /withdrawals, /admin/refund-requests…) → route web theo vai trò.
 */
export const notificationHref = (n: AppNotification, role: UserRole): string => {
  const link = n.data?.deepLink ?? "";
  if (role === "admin") {
    if (link.startsWith("/admin/maintenance")) return "/admin/maintenance";
    if (link.startsWith("/admin/refund-requests") || link.startsWith("/admin/withdrawals") || link.startsWith("/deposits")) return "/admin/deposits";
    if (link.startsWith("/admin/listings") || link.startsWith("/listings")) return "/admin/listings";
    return "/admin";
  }
  if (role === "landlord") {
    if (link.startsWith("/landlord/maintenance")) return "/landlord/maintenance";
    // Người thuê yêu cầu trả phòng → trang Sản phẩm, mở đúng phòng (?id=)
    if (link.startsWith("/landlord/rooms")) return link;
    if (link.startsWith("/deposits") || link.startsWith("/withdrawals")) return "/landlord/deposits";
    if (link.startsWith("/viewings")) return "/landlord/viewings";
    if (link.startsWith("/listings")) return "/landlord/listings";
    if (link.startsWith("/account")) return "/landlord/account";
    return "/landlord";
  }
  if (link.startsWith("/my-properties")) return "/my-properties";
  if (link.startsWith("/deposits")) return "/payment";
  if (link.startsWith("/viewings") || link.startsWith("/account")) return "/account";
  return "/account";
};
