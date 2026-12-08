"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, MessageSquareWarning, StickyNote, UserRound } from "lucide-react";
import { CustomSelect } from "@/components/ui/select";
import { toast, toastError } from "@/lib/toast";
import {
  useCancelViewing,
  useMyViewings,
  type Viewing,
  type ViewingStatus,
} from "@/features/rental/api/rental.api";
import { imgFallback, useBeProperty } from "@/features/properties/api/properties.api";
import { LISTING_PLACEHOLDER } from "@/features/listings/api/listings.api";
import { ConfirmDialog } from "@/features/rental/components/RentalUi";
import { ImageLightbox } from "@/components/common/ImageLightbox";

/**
 * Lịch hẹn xem nhà của người thuê — giữ nguyên giao diện bảng, bộ lọc, hàng mở rộng, phân trang.
 * Luồng trạng thái:
 * - REQUESTED: Đợi chủ trọ xác nhận (hủy → hủy luôn)
 * - CONFIRMED: Đã đặt lịch hẹn (hủy → chuyển chờ chủ trọ xác nhận hủy)
 * - CANCEL_REQUESTED: Chờ xác nhận hủy
 * - DECLINED: Chủ trọ từ chối (hiển thị lý do)
 * - CANCELLED: Đã hủy
 */

const STATUS: Record<ViewingStatus, { label: string; className: string; dot: string }> = {
  REQUESTED: {
    label: "Đợi chủ trọ xác nhận",
    className: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  CONFIRMED: {
    label: "Đã đặt lịch hẹn",
    className: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900",
    dot: "bg-emerald-500",
  },
  CANCEL_REQUESTED: {
    label: "Chờ xác nhận hủy",
    className: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  DECLINED: {
    label: "Chủ trọ từ chối",
    className: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "border border-dashed border-zinc-300 text-zinc-400 dark:border-zinc-600 dark:text-zinc-500",
    dot: "bg-zinc-300 dark:bg-zinc-600",
  },
};
const STATUS_KEYS = Object.keys(STATUS) as ViewingStatus[];

const PAGE_SIZE_OPTIONS = [
  { value: "5", label: "5 lịch / trang" },
  { value: "7", label: "7 lịch / trang" },
  { value: "10", label: "10 lịch / trang" },
];

const two = (n: number) => String(n).padStart(2, "0");
const dateOf = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};
const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
};

const StatusPill = ({ status }: { status: ViewingStatus }) => {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${s.className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

// ─── Chi tiết 1 lịch khi mở rộng: thông tin + ảnh của tin (GET /listings/:id) ──
const ViewingDetail = ({
  v,
  onCancel,
}: {
  v: Viewing;
  onCancel: () => void;
}) => {
  const listing = useBeProperty(v.listingId);
  const property = listing.data;
  // Chỉ ảnh thật của tin; tin chưa có ảnh thì không hiện dải ảnh (ảnh placeholder kéo giãn bị vỡ)
  const gallery = (property?.images ?? []).filter((u) => u !== LISTING_PLACEHOLDER).slice(0, 4);
  // Bấm ảnh thì mở trình xem ảnh ngay tại chỗ (xem được toàn bộ ảnh của tin), không chuyển sang trang chi tiết
  const [viewer, setViewer] = useState<number | null>(null);
  const allImages = (property?.images ?? [])
    .filter((u) => u !== LISTING_PLACEHOLDER)
    .map((url, i) => ({ url, title: `${v.listingTitle} · ảnh ${i + 1}` }));

  const canCancel = v.status === "REQUESTED" || v.status === "CONFIRMED";

  const info = [
    { icon: Clock, label: "Gửi yêu cầu lúc", value: `${timeOf(v.createdAt)} · ${dateOf(v.createdAt)}` },
    {
      icon: MapPin,
      label: "Địa điểm xem nhà",
      value: listing.isLoading ? "Đang tải…" : property?.address ?? "Tin không còn hiển thị",
    },
    { icon: UserRound, label: "Thời gian xem", value: "Thống nhất với chủ trọ qua tin nhắn" },
    ...(v.note ? [{ icon: StickyNote, label: "Ghi chú của bạn", value: v.note }] : []),
    ...(v.status === "DECLINED" && v.responseNote
      ? [{ icon: MessageSquareWarning, label: "Lý do chủ trọ từ chối", value: v.responseNote, danger: true }]
      : []),
    ...(v.status === "CONFIRMED" && v.responseNote
      ? [{ icon: StickyNote, label: "Phản hồi của chủ trọ", value: v.responseNote }]
      : []),
    ...(v.status === "CANCEL_REQUESTED"
      ? [{ icon: Clock, label: "Trạng thái hủy", value: "Đã gửi yêu cầu hủy — đợi chủ trọ xác nhận" }]
      : []),
    ...(v.cancelReason === "LISTING_DEPOSITED"
      ? [{ icon: StickyNote, label: "Lý do hủy", value: "Căn đã có người đặt cọc" }]
      : []),
  ];

  return (
    <div className="pb-5 pt-1 space-y-3 animate-in fade-in-0 slide-in-from-top-1 duration-200">
      <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40">
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
          {info.map((row) => (
            <div key={row.label} className="flex items-start gap-2.5 min-w-0">
              <row.icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${"danger" in row && row.danger ? "text-rose-500" : "text-zinc-400"}`}
              />
              <div className="min-w-0">
                <p className="text-[11.5px] text-zinc-400">{row.label}</p>
                <p
                  className={`text-[13px] font-semibold break-words ${
                    "danger" in row && row.danger
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-zinc-900 dark:text-white"
                  }`}
                >
                  {row.value}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 mt-4 pt-4 border-t border-zinc-200/70 dark:border-zinc-700/60">
          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 h-9 rounded-md border border-zinc-300 dark:border-zinc-600 text-[13px] font-semibold text-zinc-600 dark:text-zinc-300 hover:border-zinc-900 hover:text-zinc-900 dark:hover:border-white dark:hover:text-white transition-colors cursor-pointer"
            >
              Hủy lịch hẹn
            </button>
          )}
          <Link
            href={`/properties/${v.listingId}`}
            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-md bg-zinc-200/70 dark:bg-zinc-700 text-[13px] font-semibold text-zinc-900 dark:text-white no-underline hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors"
          >
            Xem tin đăng <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Khối ảnh liền nhau: ảnh đầu bo trái, ảnh cuối bo phải, hover thì ảnh giãn ra */}
      {listing.isLoading ? (
        <div className="flex h-40 sm:h-44 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        gallery.length > 0 && (
          // Mỗi ảnh chiếm 1/4 khung: tin ít ảnh không bị kéo giãn hết chiều ngang rồi cắt mất phần lớn
          <div className="flex h-40 sm:h-44 gap-1" style={{ width: `${gallery.length * 25}%` }}>
            {gallery.map((src, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setViewer(i)}
                aria-label={`Xem ảnh ${i + 1}`}
                className={`group relative flex-1 cursor-zoom-in hover:flex-[2.2] overflow-hidden bg-zinc-100 dark:bg-zinc-800 transition-[flex-grow] duration-500 ease-out ${
                  i === 0 ? "rounded-l-xl" : ""
                } ${i === gallery.length - 1 ? "rounded-r-xl" : ""}`}
              >
                <img
                  src={src}
                  onError={imgFallback}
                  alt={`${v.listingTitle} ${i + 1}`}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </button>
            ))}
          </div>
        )
      )}

      {viewer !== null && (
        <ImageLightbox images={allImages} index={viewer} onIndexChange={setViewer} onClose={() => setViewer(null)} />
      )}
    </div>
  );
};

/** Dòng phụ dưới tên tin: quận, tỉnh (tải từ tin) */
const ListingPlace = ({ listingId }: { listingId: string }) => {
  const q = useBeProperty(listingId);
  if (!q.data) return null;
  return (
    <span className="block text-[12px] text-zinc-400 truncate">
      {[q.data.district, q.data.city].filter(Boolean).join(", ")}
    </span>
  );
};

export const TenantViewingsTable = () => {
  const q = useMyViewings();
  const cancel = useCancelViewing();
  const all = useMemo(() => q.data ?? [], [q.data]);

  const [statusFilter, setStatusFilter] = useState<"all" | ViewingStatus>("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null | undefined>(undefined);
  const [pendingCancel, setPendingCancel] = useState<Viewing | null>(null);

  const statusCount = useMemo(() => {
    const c = Object.fromEntries(STATUS_KEYS.map((k) => [k, 0])) as Record<ViewingStatus, number>;
    all.forEach((v) => {
      if (v.status in c) c[v.status]++;
    });
    return c;
  }, [all]);

  const monthOptions = useMemo(() => {
    const months = Array.from(new Set(all.map((v) => monthKey(v.createdAt)))).sort().reverse();
    return [
      { value: "all", label: "Tất cả các tháng" },
      ...months.map((m) => ({ value: m, label: `Tháng ${m.slice(5)}/${m.slice(0, 4)}` })),
    ];
  }, [all]);

  const statusOptions = [
    { value: "all", label: `Tất cả trạng thái (${all.length})` },
    ...STATUS_KEYS.map((s) => ({ value: s, label: `${STATUS[s].label} (${statusCount[s]})` })),
  ];

  const visible = useMemo(
    () =>
      all.filter(
        (v) => (statusFilter === "all" || v.status === statusFilter) && (monthFilter === "all" || monthKey(v.createdAt) === monthFilter),
      ),
    [all, statusFilter, monthFilter],
  );

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const from = visible.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, visible.length);

  // Mặc định mở lịch đang hoạt động đầu tiên (tới khi người dùng tự bấm)
  const expandedId =
    expanded === undefined
      ? (all.find((v) => v.status === "REQUESTED" || v.status === "CONFIRMED" || v.status === "CANCEL_REQUESTED")?.id ?? null)
      : expanded;

  const runCancel = async () => {
    if (!pendingCancel) return;
    try {
      const updated = await cancel.mutateAsync({ id: pendingCancel.id });
      if (updated.status === "CANCEL_REQUESTED") {
        toast.success("Đã gửi yêu cầu hủy lịch hẹn", {
          description: "Đợi chủ trọ xác nhận để hoàn tất hủy lịch.",
        });
      } else {
        toast.success("Đã hủy lịch hẹn");
      }
    } catch (err) {
      toastError(err, "Không hủy được lịch hẹn");
      throw err;
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-[1.15rem] font-extrabold text-zinc-900 dark:text-white">Lịch hẹn xem nhà</h2>
          <RefreshButton keys={[["rental", "viewings"], ["properties", "detail"]]} className="h-8 px-3" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {STATUS_KEYS.map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 text-[12px] text-zinc-500 dark:text-zinc-400">
              <span className={`w-2 h-2 rounded-full ${STATUS[s].dot}`} />
              {STATUS[s].label}
              <span className="font-bold text-zinc-900 dark:text-white tabular-nums">{statusCount[s]}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        <CustomSelect
          options={monthOptions}
          value={monthFilter}
          onChange={(v) => {
            setMonthFilter(v);
            setPage(1);
          }}
        />
        <CustomSelect
          options={statusOptions}
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v as "all" | ViewingStatus);
            setPage(1);
          }}
        />
        <CustomSelect
          options={PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onChange={(v) => {
            setPageSize(Number(v));
            setPage(1);
          }}
        />
      </div>

      {/* Bảng */}
      <div className="hidden md:grid grid-cols-[110px_80px_1fr_180px_44px] gap-4 px-1 pb-3 text-[12px] font-medium text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
        <span>Ngày gửi</span>
        <span>Giờ gửi</span>
        <span>Bất động sản</span>
        <span>Trạng thái</span>
        <span />
      </div>

      {q.isLoading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-[13px] text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải lịch hẹn…
        </div>
      ) : visible.length === 0 ? (
        <div className="py-14 text-center">
          <CalendarDays className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-600" />
          <p className="mt-2 text-[13.5px] text-zinc-500 dark:text-zinc-400">
            {all.length === 0
              ? "Bạn chưa đặt lịch xem nào. Bấm “Đặt lịch xem” ở trang chi tiết tin để gửi yêu cầu."
              : "Không có lịch hẹn nào khớp bộ lọc."}
          </p>
        </div>
      ) : (
        <ul>
          {pageItems.map((v) => {
            const open = expandedId === v.id;
            return (
              <li key={v.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : v.id)}
                  className="w-full grid grid-cols-[1fr_auto] md:grid-cols-[110px_80px_1fr_180px_44px] items-center gap-x-4 gap-y-1 px-1 py-3.5 text-left cursor-pointer group"
                >
                  <span className="text-[13px] font-semibold text-zinc-900 dark:text-white tabular-nums">
                    {dateOf(v.createdAt)}
                    <span className="md:hidden font-normal text-zinc-400"> · {timeOf(v.createdAt)}</span>
                  </span>
                  <span className="hidden md:flex items-center gap-1.5 text-[13px] text-zinc-600 dark:text-zinc-300 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    {timeOf(v.createdAt)}
                  </span>
                  <span className="col-span-2 md:col-span-1 min-w-0 order-last md:order-0">
                    <span className="block text-[13px] font-semibold text-zinc-900 dark:text-white truncate">{v.listingTitle}</span>
                    <ListingPlace listingId={v.listingId} />
                  </span>
                  <span className="hidden md:block">
                    <StatusPill status={v.status} />
                  </span>
                  <span className="flex items-center gap-2 justify-end">
                    <span className="md:hidden">
                      <StatusPill status={v.status} />
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                        open
                          ? "bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-900 rotate-90"
                          : "border-zinc-200 dark:border-zinc-700 text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white"
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </span>
                </button>

                {open && (
                  <ViewingDetail
                    v={v}
                    onCancel={() => setPendingCancel(v)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Phân trang */}
      {visible.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-5">
          <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            Hiển thị <span className="font-semibold text-zinc-900 dark:text-white">{from}–{to}</span> trong{" "}
            <span className="font-semibold text-zinc-900 dark:text-white">{visible.length}</span> lịch hẹn
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Trang trước"
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`w-9 h-9 rounded-full text-[13px] font-semibold tabular-nums transition-colors cursor-pointer ${
                  n === currentPage
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Trang sau"
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingCancel}
        onOpenChange={(o) => !o && setPendingCancel(null)}
        title={pendingCancel?.status === "CONFIRMED" ? "Gửi yêu cầu hủy lịch hẹn?" : "Hủy lịch hẹn này?"}
        description={
          pendingCancel?.status === "CONFIRMED"
            ? `${pendingCancel.listingTitle} — Lịch hẹn này đã được chủ trọ xác nhận nên sẽ chuyển sang trạng thái Chờ chủ trọ xác nhận hủy.`
            : pendingCancel?.listingTitle
        }
        confirmLabel={pendingCancel?.status === "CONFIRMED" ? "Gửi yêu cầu hủy" : "Hủy lịch hẹn"}
        danger
        onConfirm={runCancel}
      />
    </div>
  );
};
