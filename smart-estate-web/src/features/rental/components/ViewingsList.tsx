"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquareWarning, Phone, StickyNote } from "lucide-react";
import { toast, toastError } from "@/lib/toast";
import {
  useAcceptViewing,
  useApproveCancelViewing,
  useCancelViewing,
  useDeclineViewing,
  useMyViewings,
  type Viewing,
  type ViewingStatus,
} from "@/features/rental/api/rental.api";
import { usePublicUsers } from "@/features/user/api/public-user.api";
import { VIEWING_STATUS, dt, shortId, type Tone } from "@/features/rental/lib/labels";
import { ConfirmDialog, ListState, RowButton, StatusPill } from "@/features/rental/components/RentalUi";
import { cn } from "@/lib/utils";

type Role = "tenant" | "landlord";
type Pending = { kind: "cancel" | "accept" | "decline" | "approve_cancel"; viewing: Viewing } | null;

const LANDLORD_STATUS_LABEL: Record<ViewingStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Chờ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã xác nhận", tone: "success" },
  CANCEL_REQUESTED: { label: "Khách yêu cầu hủy", tone: "info" },
  DECLINED: { label: "Đã từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
};

const DECLINE_REASON_PRESETS = [
  "Phòng hiện đang có khách giữ chỗ / chuẩn bị ký hợp đồng",
  "Chủ trọ bận lịch trong thời gian này, vui lòng nhắn tin để hẹn lại",
  "Phòng đang sửa chữa / bảo trì, chưa thể đón khách xem",
  "Không phù hợp tiêu chí cho thuê",
];

/**
 * Lịch hẹn xem nhà (GET /viewings/mine).
 * - Chủ trọ: Xác nhận lịch (ACCEPT) · Từ chối kèm lý do mẫu/tự viết (DECLINE) · Xác nhận hủy khi khách yêu cầu hủy (APPROVE_CANCEL).
 * - Người thuê: Hủy lịch (hủy ngay nếu chưa xác nhận, hoặc gửi yêu cầu chờ chủ trọ xác nhận hủy nếu đã xác nhận).
 */
/** `listingId`: chỉ hiện lịch của một tin (trang Sản phẩm của chủ trọ) */
export const ViewingsList = ({ role, listingId }: { role: Role; listingId?: string }) => {
  const q = useMyViewings();
  const cancel = useCancelViewing();
  const accept = useAcceptViewing();
  const decline = useDeclineViewing();
  const approveCancel = useApproveCancelViewing();
  const [filter, setFilter] = useState<"all" | ViewingStatus>("all");
  const [pending, setPending] = useState<Pending>(null);

  const all = useMemo(
    () => (q.data ?? []).filter((v) => !listingId || v.listingId === listingId),
    [q.data, listingId],
  );
  const tenantIds = useMemo(
    () => (role === "landlord" ? all.map((v) => v.tenantId) : []),
    [all, role],
  );
  const { byId: tenantsById } = usePublicUsers(tenantIds);

  const statusMetaOf = (status: ViewingStatus) =>
    role === "landlord" ? LANDLORD_STATUS_LABEL[status] : VIEWING_STATUS[status];

  const filters: { key: "all" | ViewingStatus; label: string }[] = [
    { key: "all", label: "Tất cả" },
    { key: "REQUESTED", label: role === "landlord" ? "Chờ xác nhận" : "Đợi chủ trọ xác nhận" },
    { key: "CONFIRMED", label: role === "landlord" ? "Đã xác nhận" : "Đã đặt lịch hẹn" },
    { key: "CANCEL_REQUESTED", label: role === "landlord" ? "Khách yêu cầu hủy" : "Chờ xác nhận hủy" },
    { key: "DECLINED", label: role === "landlord" ? "Đã từ chối" : "Chủ trọ từ chối" },
    { key: "CANCELLED", label: "Đã hủy" },
  ];

  const list = useMemo(() => all.filter((v) => filter === "all" || v.status === filter), [all, filter]);
  const count = (k: "all" | ViewingStatus) => all.filter((v) => k === "all" || v.status === k).length;

  const run = async (note: string) => {
    if (!pending) return;
    const { kind, viewing } = pending;
    try {
      if (kind === "cancel") {
        const updated = await cancel.mutateAsync({ id: viewing.id });
        toast.success(
          updated.status === "CANCEL_REQUESTED"
            ? "Đã gửi yêu cầu hủy — đợi chủ trọ xác nhận"
            : "Đã hủy lịch hẹn",
        );
      } else if (kind === "accept") {
        await accept.mutateAsync({ id: viewing.id, note: note || undefined });
        toast.success("Đã xác nhận lịch hẹn", {
          description: "Người thuê sẽ thấy trạng thái Đã đặt lịch hẹn.",
        });
      } else if (kind === "decline") {
        await decline.mutateAsync({ id: viewing.id, note });
        toast.success("Đã từ chối lịch hẹn");
      } else if (kind === "approve_cancel") {
        await approveCancel.mutateAsync({ id: viewing.id });
        toast.success("Đã xác nhận hủy lịch hẹn");
      }
    } catch (err) {
      toastError(err, "Không thực hiện được");
      throw err;
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "h-8 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors cursor-pointer",
              filter === f.key
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300",
            )}
          >
            {f.label} <span className="opacity-60 tabular-nums">{count(f.key)}</span>
          </button>
        ))}
      </div>

      <ListState
        loading={q.isLoading}
        error={q.error}
        onRetry={() => q.refetch()}
        empty={list.length === 0}
        emptyText={
          role === "tenant"
            ? "Chưa có lịch hẹn nào. Bấm “Đặt lịch xem” ở trang chi tiết tin để gửi yêu cầu."
            : "Chưa có người thuê nào gửi yêu cầu xem nhà."
        }
      >
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {list.map((v) => {
            const s = statusMetaOf(v.status);
            const tenant = role === "landlord" ? tenantsById.get(v.tenantId) : undefined;
            return (
              <li key={v.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/properties/${v.listingId}`}
                    className="inline-flex max-w-full items-center gap-1 text-[14px] font-bold text-zinc-900 hover:underline dark:text-white"
                  >
                    <span className="truncate">{v.listingTitle}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-zinc-400">
                    <span>Gửi lúc {dt(v.createdAt)}</span>
                    {role === "landlord" && (
                      <>
                        <span>· Người thuê: {tenant?.fullName ?? `#${shortId(v.tenantId)}`}</span>
                        {tenant?.phone && (
                          <a
                            href={`tel:${tenant.phone}`}
                            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                          >
                            <Phone className="h-3 w-3" /> {tenant.phone}
                          </a>
                        )}
                      </>
                    )}
                    {v.cancelReason === "LISTING_DEPOSITED" && <span>· Tự hủy vì căn đã có người đặt cọc</span>}
                  </p>
                  {v.note && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-zinc-600 dark:text-zinc-300">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      {v.note}
                    </p>
                  )}
                  {v.status === "DECLINED" && v.responseNote && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-rose-600 dark:text-rose-400">
                      <MessageSquareWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>Lý do từ chối: {v.responseNote}</span>
                    </p>
                  )}
                  {v.status === "CONFIRMED" && v.responseNote && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>Ghi chú xác nhận: {v.responseNote}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <StatusPill {...s} />
                  {role === "tenant" && (v.status === "REQUESTED" || v.status === "CONFIRMED") && (
                    <RowButton variant="danger" onClick={() => setPending({ kind: "cancel", viewing: v })}>
                      Hủy lịch hẹn
                    </RowButton>
                  )}
                  {role === "landlord" && v.status === "REQUESTED" && (
                    <>
                      <RowButton variant="primary" onClick={() => setPending({ kind: "accept", viewing: v })}>
                        Xác nhận
                      </RowButton>
                      <RowButton variant="danger" onClick={() => setPending({ kind: "decline", viewing: v })}>
                        Từ chối
                      </RowButton>
                    </>
                  )}
                  {role === "landlord" && v.status === "CANCEL_REQUESTED" && (
                    <RowButton variant="danger" onClick={() => setPending({ kind: "approve_cancel", viewing: v })}>
                      Xác nhận hủy
                    </RowButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </ListState>

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title={
          pending?.kind === "accept"
            ? "Xác nhận lịch hẹn xem nhà?"
            : pending?.kind === "decline"
              ? "Từ chối yêu cầu xem nhà?"
              : pending?.kind === "approve_cancel"
                ? "Xác nhận hủy lịch hẹn?"
                : pending?.viewing.status === "CONFIRMED"
                  ? "Gửi yêu cầu hủy lịch hẹn?"
                  : "Hủy lịch hẹn này?"
        }
        description={
          pending?.kind === "approve_cancel"
            ? `${pending.viewing.listingTitle} — Xác nhận đồng ý hủy lịch hẹn theo yêu cầu của người thuê.`
            : pending?.viewing.listingTitle
        }
        confirmLabel={
          pending?.kind === "accept"
            ? "Xác nhận lịch"
            : pending?.kind === "decline"
              ? "Từ chối"
              : pending?.kind === "approve_cancel"
                ? "Xác nhận hủy"
                : "Hủy lịch hẹn"
        }
        danger={pending?.kind !== "accept"}
        withNote={pending?.kind === "decline" || pending?.kind === "accept"}
        noteRequired={pending?.kind === "decline"}
        notePresets={pending?.kind === "decline" ? DECLINE_REASON_PRESETS : undefined}
        notePlaceholder={
          pending?.kind === "decline"
            ? "Chọn lý do mẫu ở trên hoặc nhập lý do từ chối cho người thuê (bắt buộc)..."
            : "Lời nhắn cho người thuê (không bắt buộc)..."
        }
        onConfirm={run}
      />
    </div>
  );
};
