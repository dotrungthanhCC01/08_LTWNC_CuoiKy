"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { Tone } from "@/features/rental/lib/labels";
import type { Dto } from "@/types/api";

// ─── Kiểu dữ liệu sinh từ OpenAPI của service rental (src/types/api), không viết tay ─
export type MaintenanceRestriction = Dto<"rental", "MaintenanceRestrictionDto">;
/** `evidenceUrls`: link xem tạm ảnh bằng chứng (presigned, hết hạn sau ~15 phút) */
export type MaintenanceReportSummary = Dto<"rental", "MaintenanceReportSummaryDto">;
/** `warnedAt`: lúc quản trị viên cảnh cáo chủ trọ vì yêu cầu này (chưa sửa xong thì chủ trọ bị chặn đăng tin, rút tiền) */
export type MaintenanceRequest = Dto<"rental", "MaintenanceRequestDto">;
export type MaintenanceReportAdmin = Dto<"rental", "MaintenanceReportAdminDto">;

export type MaintenanceCategory = MaintenanceRequest["category"];
export type MaintenanceStatus = MaintenanceRequest["status"];
export type MaintenanceReportStatus = MaintenanceReportSummary["status"];
export type MaintenancePenaltyAction = MaintenanceReportSummary["penaltyAction"];

export type ResolveMaintenanceDecision = Dto<"rental", "ResolveMaintenanceReportDto">["decision"];

/** Ảnh bằng chứng khi báo cáo: 1–5 ảnh jpg/png/webp, mỗi ảnh ≤ 5 MB (BE kiểm lại) */
export const EVIDENCE_MAX_FILES = 5;
export const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024;
export const EVIDENCE_ACCEPT = "image/jpeg,image/png,image/webp";

export const MAINTENANCE_CATEGORIES: MaintenanceCategory[] = [
  "ELECTRIC",
  "WATER",
  "FURNITURE",
  "OTHER",
];

export const MAINTENANCE_CATEGORY_LABEL: Record<MaintenanceCategory, string> = {
  ELECTRIC: "Điện",
  WATER: "Nước",
  FURNITURE: "Nội thất",
  OTHER: "Khác",
};

/** Nhãn hiển thị phía Người thuê (khớp đúng luồng: Đợi chủ trọ xác nhận → Đợi sửa chữa → Đã được sửa) */
export const TENANT_MAINTENANCE_STATUS: Record<MaintenanceStatus, { label: string; tone: Tone }> = {
  PENDING_LANDLORD: { label: "Đợi chủ trọ xác nhận", tone: "warning" },
  WAITING_REPAIR: { label: "Đợi sửa chữa", tone: "info" },
  COMPLETED: { label: "Đã được sửa", tone: "success" },
  REPORTED: { label: "Đã báo cáo Admin", tone: "danger" },
  RESOLVED_BY_ADMIN: { label: "Admin đã xử lý", tone: "neutral" },
};

/** Nhãn hiển thị phía Chủ trọ */
export const LANDLORD_MAINTENANCE_STATUS: Record<MaintenanceStatus, { label: string; tone: Tone }> = {
  PENDING_LANDLORD: { label: "Chờ xác nhận", tone: "warning" },
  WAITING_REPAIR: { label: "Đợi sửa chữa", tone: "info" },
  COMPLETED: { label: "Đã được sửa", tone: "success" },
  REPORTED: { label: "Bị khách báo cáo Admin", tone: "danger" },
  RESOLVED_BY_ADMIN: { label: "Admin đã xử phạt", tone: "danger" },
};

export const REPORT_STATUS_META: Record<MaintenanceReportStatus, { label: string; tone: Tone }> = {
  OPEN: { label: "Chờ xử lý", tone: "warning" },
  RESOLVED: { label: "Đã cảnh cáo", tone: "danger" },
  DISMISSED: { label: "Đã bác bỏ", tone: "neutral" },
};

export const PENALTY_ACTION_META: Record<MaintenancePenaltyAction, { label: string; tone: Tone }> = {
  NONE: { label: "Không xử phạt", tone: "neutral" },
  WARNING: { label: "Cảnh cáo", tone: "warning" },
  LOCK_ACCOUNT: { label: "Khóa tài khoản", tone: "danger" },
};

export const maintenanceKeys = {
  all: ["maintenance"] as const,
  mine: (params?: { listingId?: string; status?: MaintenanceStatus }) =>
    ["maintenance", "mine", params?.listingId ?? "ALL", params?.status ?? "ALL"] as const,
  adminReports: (status?: MaintenanceReportStatus) =>
    ["maintenance", "admin", "reports", status ?? "ALL"] as const,
  openReportCount: ["maintenance", "admin", "open-count"] as const,
  restriction: ["maintenance", "restriction"] as const,
};

async function fetchAllMyMaintenance(params?: { listingId?: string; status?: MaintenanceStatus }) {
  const all: MaintenanceRequest[] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await api.get<MaintenanceRequest[]>("/maintenance/mine", {
      params: {
        page,
        pageSize: 50,
        ...(params?.listingId ? { listingId: params.listingId } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
    });
    all.push(...res.data);
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
}

export const useMyMaintenance = (
  params?: { listingId?: string; status?: MaintenanceStatus },
  enabled = true,
) =>
  useQuery({
    queryKey: maintenanceKeys.mine(params),
    queryFn: () => fetchAllMyMaintenance(params),
    enabled,
    staleTime: 20_000,
  });

export const useCreateMaintenance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Dto<"rental", "CreateMaintenanceDto">) =>
      (await api.post<MaintenanceRequest>("/maintenance", input)).data,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: maintenanceKeys.all });
    },
  });
};

export const useConfirmMaintenance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string } & Dto<"rental", "ConfirmMaintenanceDto">) => {
      const body: Dto<"rental", "ConfirmMaintenanceDto"> = {};
      if (input.scheduledAt) body.scheduledAt = new Date(input.scheduledAt).toISOString();
      if (input.note?.trim()) body.note = input.note.trim();
      return (await api.post<MaintenanceRequest>(`/maintenance/${input.id}/confirm`, body)).data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: maintenanceKeys.all });
    },
  });
};

export const useCompleteMaintenance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string } & Dto<"rental", "CompleteMaintenanceDto">) => {
      const body: Dto<"rental", "CompleteMaintenanceDto"> = {};
      if (input.rating != null) body.rating = input.rating;
      if (input.reviewNote?.trim()) body.reviewNote = input.reviewNote.trim();
      return (await api.post<MaintenanceRequest>(`/maintenance/${input.id}/complete`, body)).data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: maintenanceKeys.all });
    },
  });
};

export const useReportMaintenance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; reason: string; files: File[] }) => {
      const form = new FormData();
      form.append("reason", input.reason.trim());
      input.files.forEach((f) => form.append("evidence", f));
      return (
        await api.post<MaintenanceRequest>(`/maintenance/${input.id}/report`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: maintenanceKeys.all });
    },
  });
};

async function fetchAllAdminReports(status?: MaintenanceReportStatus) {
  const all: MaintenanceReportAdmin[] = [];
  for (let page = 1; page <= 10; page++) {
    const res = await api.get<MaintenanceReportAdmin[]>("/admin/maintenance/reports", {
      params: { page, pageSize: 50, ...(status ? { status } : {}) },
    });
    all.push(...res.data);
    if (page >= (res.meta.totalPages ?? 1)) break;
  }
  return all;
}

export const useAdminMaintenanceReports = (status?: MaintenanceReportStatus, enabled = true) =>
  useQuery({
    queryKey: maintenanceKeys.adminReports(status),
    queryFn: () => fetchAllAdminReports(status),
    enabled,
    staleTime: 20_000,
  });

export const useOpenMaintenanceReportCount = (enabled = true) => {
  const q = useQuery({
    queryKey: maintenanceKeys.openReportCount,
    queryFn: async () => {
      const res = await api.get<MaintenanceReportAdmin[]>("/admin/maintenance/reports", {
        params: { status: "OPEN", page: 1, pageSize: 1 },
      });
      return res.meta.total ?? res.data.length;
    },
    enabled,
    staleTime: 30_000,
  });
  return q.data ?? 0;
};

export const useResolveMaintenanceReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { reportId: string } & Dto<"rental", "ResolveMaintenanceReportDto">) =>
      (
        await api.post<MaintenanceReportAdmin>(`/admin/maintenance/reports/${input.reportId}/resolve`, {
          decision: input.decision,
          adminNote: input.adminNote.trim(),
        } satisfies Dto<"rental", "ResolveMaintenanceReportDto">)
      ).data,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: maintenanceKeys.all });
    },
  });
};

/** Chủ trọ: đang bị chặn đăng tin / rút tiền vì còn yêu cầu bảo trì bị cảnh cáo chưa sửa xong */
export const useMaintenanceRestriction = (enabled = true) =>
  useQuery({
    queryKey: maintenanceKeys.restriction,
    queryFn: async () => (await api.get<MaintenanceRestriction>("/maintenance/restriction")).data,
    enabled,
    // Người thuê xác nhận ở máy khác → chủ trọ tự thấy mở khóa sau tối đa 15 giây
    staleTime: 10_000,
    refetchInterval: 15_000,
  });
