"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, StickyNote } from "lucide-react";
import { toast, toastError } from "@/lib/toast";
import {
  useCancelViewing,
  useConfirmViewed,
  useDeclineViewing,
  useMyViewings,
  type Viewing,
  type ViewingStatus,
} from "@/features/rental/api/rental.api";
import { VIEWING_STATUS, dt, shortId } from "@/features/rental/lib/labels";
import { ConfirmDialog, ListState, RowButton, StatusPill } from "@/features/rental/components/RentalUi";
import { cn } from "@/lib/utils";

type Role = "tenant" | "landlord";
type Pending = { kind: "cancel" | "viewed" | "decline"; viewing: Viewing } | null;

const FILTERS: { key: "all" | ViewingStatus; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "REQUESTED", label: "Chờ xem" },
  { key: "CONFIRMED", label: "Đã xem" },
  { key: "DECLINED", label: "Bị từ chối" },
  { key: "CANCELLED", label: "Đã hủy" },
];

/**
 * Lịch xem nhà (GET /viewings/mine). BE không có giờ hẹn — hai bên thống nhất qua chat.
 * - Người thuê: Đã đi xem (confirm-viewed) · Hủy lịch (cancel)
 * - Chủ trọ: chỉ Từ chối (respond DECLINE), BE không có "chấp nhận"
 */
export const ViewingsList = ({ role }: { role: Role }) => {
  const q = useMyViewings();
  const cancel = useCancelViewing();
  const viewed = useConfirmViewed();
  const decline = useDeclineViewing();
  const [filter, setFilter] = useState<"all" | ViewingStatus>("all");
  const [pending, setPending] = useState<Pending>(null);

  const list = useMemo(() => (q.data ?? []).filter((v) => filter === "all" || v.status === filter), [q.data, filter]);
  const count = (k: "all" | ViewingStatus) => (q.data ?? []).filter((v) => k === "all" || v.status === k).length;

  const run = async (note: string) => {
    if (!pending) return;
    const { kind, viewing } = pending;
    try {
      if (kind === "cancel") await cancel.mutateAsync({ id: viewing.id });
      if (kind === "viewed") await viewed.mutateAsync({ id: viewing.id });
      if (kind === "decline") await decline.mutateAsync({ id: viewing.id, note: note || undefined });
      toast.success(
        kind === "cancel" ? "Đã hủy lịch xem" : kind === "viewed" ? "Đã xác nhận đi xem" : "Đã từ chối lịch xem",
      );
    } catch (err) {
      toastError(err, "Không thực hiện được");
      throw err;
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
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
            ? "Chưa có lịch xem nào. Bấm “Đặt lịch xem” ở trang chi tiết tin để gửi yêu cầu."
            : "Chưa có người thuê nào gửi yêu cầu xem nhà."
        }
      >
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {list.map((v) => {
            const s = VIEWING_STATUS[v.status];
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
                  <p className="mt-0.5 text-[12px] text-zinc-400">
                    Gửi lúc {dt(v.createdAt)}
                    {role === "landlord" && <> · Người thuê #{shortId(v.tenantId)}</>}
                    {v.cancelReason === "LISTING_DEPOSITED" && " · Tự hủy vì căn đã có người đặt cọc"}
                  </p>
                  {v.note && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-zinc-600 dark:text-zinc-300">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      {v.note}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <StatusPill {...s} />
                  {v.status === "REQUESTED" && role === "tenant" && (
                    <>
                      <RowButton variant="primary" onClick={() => setPending({ kind: "viewed", viewing: v })}>
                        Đã đi xem
                      </RowButton>
                      <RowButton variant="danger" onClick={() => setPending({ kind: "cancel", viewing: v })}>
                        Hủy lịch
                      </RowButton>
                    </>
                  )}
                  {v.status === "REQUESTED" && role === "landlord" && (
                    <RowButton variant="danger" onClick={() => setPending({ kind: "decline", viewing: v })}>
                      Từ chối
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
          pending?.kind === "cancel"
            ? "Hủy lịch xem này?"
            : pending?.kind === "viewed"
              ? "Xác nhận bạn đã đi xem nhà?"
              : "Từ chối yêu cầu xem nhà?"
        }
        description={pending?.viewing.listingTitle}
        confirmLabel={pending?.kind === "cancel" ? "Hủy lịch" : pending?.kind === "viewed" ? "Đã đi xem" : "Từ chối"}
        danger={pending?.kind !== "viewed"}
        withNote={pending?.kind === "decline"}
        notePlaceholder="Lời nhắn cho người thuê (không bắt buộc)"
        onConfirm={run}
      />
    </div>
  );
};
