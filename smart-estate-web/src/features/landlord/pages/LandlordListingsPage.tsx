"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Pencil, Settings2, AlertCircle, RefreshCw, MessageSquareWarning, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useListingAction, useMyListings, type ManagedProperty } from "@/features/listings/api/listings.api";
import { toast, toastError } from "@/lib/toast";
import { STATUS_DOT, STATUS_LABEL, formatShortVnd } from "@/features/landlord/lib/landlordStats";
import { ApprovalStepper } from "@/features/landlord/components/ListingProgress";
import { usePostListing } from "@/features/landlord/context/PostListingContext";
import { CustomSelect } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type { Tone } from "@/features/rental/lib/labels";
import { StatusPill as TonePill } from "@/features/rental/components/RentalUi";

/**
 * Quản lý đăng tin dạng bảng: tìm theo tên/địa chỉ, lọc trạng thái duyệt, sắp xếp, phân trang.
 * Mỗi dòng có tiến trình duyệt 3 bước (Đăng tin → Chờ duyệt → Hiển thị công khai); tin bị từ chối kèm lý do.
 */
type Filter = "all" | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "HIDDEN";
const FILTERS: { key: Filter; label: string; match: (p: ManagedProperty) => boolean }[] = [
  { key: "all", label: "Tất cả", match: () => true },
  { key: "PENDING_REVIEW", label: "Chờ duyệt", match: (p) => p.approvalStatus === "PENDING_REVIEW" },
  { key: "APPROVED", label: "Đã duyệt", match: (p) => p.approvalStatus === "APPROVED" && p.beStatus !== "HIDDEN" },
  { key: "REJECTED", label: "Bị từ chối", match: (p) => p.approvalStatus === "REJECTED" },
  { key: "HIDDEN", label: "Đang ẩn", match: (p) => p.beStatus === "HIDDEN" },
];

type Sort = "newest" | "oldest" | "priceDesc" | "priceAsc";
const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "oldest", label: "Cũ nhất" },
  { value: "priceDesc", label: "Giá cao → thấp" },
  { value: "priceAsc", label: "Giá thấp → cao" },
];
const PAGE_SIZES = [
  { value: "5", label: "5 dòng / trang" },
  { value: "7", label: "7 dòng / trang" },
];

const APPROVAL: Record<NonNullable<ManagedProperty["approvalStatus"]>, { label: string; tone: Tone }> = {
  PENDING_REVIEW: { label: "Chờ duyệt", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "success" },
  REJECTED: { label: "Bị từ chối", tone: "danger" },
};

const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("vi-VN") : "—");
const COLS = "lg:grid-cols-[minmax(0,1fr)_96px_92px_330px_120px_124px]";

export const LandlordListingsPage = () => {
  const { data = [], isLoading, isError, error, refetch } = useMyListings();
  const { openEditListing } = usePostListing();
  const action = useListingAction();
  // Ẩn: chỉ tin đang trống (BE: AVAILABLE → HIDDEN); hiện lại: tin đang ẩn
  const toggleHidden = async (p: ManagedProperty) => {
    const hide = p.beStatus !== "HIDDEN";
    try {
      await action.mutateAsync({ id: p.id, action: hide ? "hide" : "unhide" });
      toast.success(hide ? "Ẩn tin thành công" : "Hiện lại tin thành công", { description: p.title });
    } catch (err) {
      toastError(err, hide ? "Không ẩn được tin" : "Không hiện lại được tin");
    }
  };
  const focusId = useSearchParams().get("id");
  const [filter, setFilter] = useState<Filter>("all");
  const [kw, setKw] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);

  const list = useMemo(() => {
    const k = kw.trim().toLowerCase();
    const match = FILTERS.find((f) => f.key === filter)!.match;
    return data
      .filter((p) => match(p) && (!k || p.title.toLowerCase().includes(k) || `${p.address} ${p.district}`.toLowerCase().includes(k)))
      .sort((a, b) =>
        sort === "priceDesc"
          ? b.priceVnd - a.priceVnd
          : sort === "priceAsc"
            ? a.priceVnd - b.priceVnd
            : sort === "oldest"
              ? (a.postedAt ?? "").localeCompare(b.postedAt ?? "")
              : (b.postedAt ?? "").localeCompare(a.postedAt ?? ""),
      );
  }, [data, filter, kw, sort]);

  // Đổi bộ lọc / tìm kiếm / số dòng → về trang 1 (chỉnh trong lúc render, không dùng effect)
  const resetKey = `${filter}|${kw}|${sort}|${pageSize}`;
  const [prevKey, setPrevKey] = useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, pages);
  const rows = list.slice((cur - 1) * pageSize, cur * pageSize);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 rounded-[24px] bg-secondary animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-24 flex flex-col items-center gap-3 text-center">
        <AlertCircle className="w-8 h-8 text-[#86402F]" />
        <p className="text-[14px]">{getErrorMessage(error)}</p>
        <button onClick={() => refetch()} className="flex items-center gap-1.5 px-4 h-10 rounded-full bg-primary text-primary-foreground text-[13px] font-semibold cursor-pointer">
          <RefreshCw className="w-4 h-4" /> Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-medium tracking-tight leading-none">Quản lý đăng tin</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">Theo dõi tiến trình duyệt và trạng thái của từng tin đăng</p>
      </div>

      {/* Lọc theo trạng thái duyệt */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "px-4 h-10 rounded-full text-[13px] font-medium transition-colors cursor-pointer",
              filter === f.key ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
            )}
          >
            {f.label} <span className="ml-1 opacity-60 tabular-nums">{data.filter(f.match).length}</span>
          </button>
        ))}
      </div>

      <div className="rounded-[24px] bg-card p-4 sm:p-5">
        {/* Thanh công cụ */}
        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_170px]">
          <label className="flex h-10 items-center gap-2 rounded-full bg-background px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="Tìm theo tên tin hoặc địa chỉ"
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
            />
          </label>
          <CustomSelect value={sort} onChange={(v) => setSort(v as Sort)} options={SORT_OPTIONS} />
          <CustomSelect value={String(pageSize)} onChange={(v) => setPageSize(Number(v))} options={PAGE_SIZES} />
        </div>

        {/* Đầu bảng */}
        <div className={cn("hidden gap-4 border-b border-border px-2 pb-3 text-[12px] font-medium text-muted-foreground lg:grid", COLS)}>
          <span>Tin đăng</span>
          <span className="text-right">Giá / tháng</span>
          <span>Ngày đăng</span>
          <span className="text-center">Tiến trình duyệt</span>
          <span>Trạng thái</span>
          <span className="text-right">Thao tác</span>
        </div>

        {rows.length === 0 ? (
          <p className="py-16 text-center text-[13px] text-muted-foreground">
            {data.length === 0 ? "Bạn chưa đăng tin nào." : "Không có tin nào khớp bộ lọc."}
          </p>
        ) : (
          <ul>
            {rows.map((p) => {
              const a = APPROVAL[p.approvalStatus ?? "PENDING_REVIEW"];
              return (
                <li key={p.id} className={cn("border-b border-border last:border-0", focusId === p.id && "rounded-2xl bg-secondary/40")}>
                  <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-2 py-3", COLS)}>
                    {/* Tin đăng */}
                    <div className="flex min-w-0 items-center gap-3">
                      <img src={p.thumbnailUrl} alt="" className="h-12 w-16 shrink-0 rounded-xl bg-secondary object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-medium">{p.title}</p>
                        <p className="truncate text-[11.5px] text-muted-foreground">
                          {p.address}, {p.district}
                        </p>
                        {p.approvalStatus === "REJECTED" && p.rejectReason && (
                          <p className="flex items-start gap-1 text-[11.5px] leading-snug text-[#86402F] dark:text-[#E3AE9F]" title={p.rejectReason}>
                            <MessageSquareWarning className="mt-px h-3.5 w-3.5 shrink-0" />
                            <span className="line-clamp-2">Lý do từ chối: {p.rejectReason} — bấm Sửa để gửi duyệt lại</span>
                          </p>
                        )}
                      </div>
                    </div>
                    {/* Giá */}
                    <span className="hidden text-right text-[13px] font-semibold tabular-nums lg:block">{formatShortVnd(p.priceVnd)}</span>
                    {/* Ngày đăng */}
                    <span className="hidden text-[12.5px] tabular-nums text-muted-foreground lg:block">{fmtDate(p.postedAt)}</span>
                    {/* Tiến trình 3 bước: Đăng tin → Chờ duyệt → Hiển thị công khai */}
                    <span className="hidden justify-center lg:flex">
                      <ApprovalStepper p={p} showNotes />
                    </span>
                    {/* Trạng thái BĐS */}
                    <span className="hidden items-center gap-1.5 text-[12.5px] lg:flex">
                      <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT[p.beStatus])} /> {STATUS_LABEL[p.beStatus]}
                    </span>
                    {/* Thao tác */}
                    <span className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        title="Sửa tin"
                        onClick={() => openEditListing(p)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-background hover:bg-secondary cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {(p.beStatus === "AVAILABLE" || p.beStatus === "HIDDEN") ? (
                        <button
                          type="button"
                          title={p.beStatus === "HIDDEN" ? "Hiện lại tin" : "Ẩn tin"}
                          disabled={action.isPending && action.variables?.id === p.id}
                          onClick={() => toggleHidden(p)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-background hover:bg-secondary disabled:opacity-50 cursor-pointer"
                        >
                          {action.isPending && action.variables?.id === p.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : p.beStatus === "HIDDEN" ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </button>
                      ) : (
                        <span
                          title="Tin đang giữ chỗ / đã cọc / đã cho thuê nên không ẩn được"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-muted-foreground opacity-40"
                        >
                          <EyeOff className="h-4 w-4" />
                        </span>
                      )}
                      <Link
                        href={`/landlord/rooms?id=${p.id}`}
                        title="Quản lý sản phẩm"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-background text-foreground hover:bg-secondary"
                      >
                        <Settings2 className="h-4 w-4" />
                      </Link>
                    </span>
                    {/* Màn hình nhỏ: giá, duyệt, trạng thái + tiến trình xuống dòng riêng */}
                    <div className="col-span-2 space-y-3 lg:hidden">
                      <p className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                        <span className="font-semibold text-foreground">{formatShortVnd(p.priceVnd)}/tháng</span>·
                        <TonePill label={a.label} tone={a.tone} />·
                        <span>{STATUS_LABEL[p.beStatus]}</span>· <span>Đăng {fmtDate(p.postedAt)}</span>
                      </p>
                      <ApprovalStepper p={p} showNotes />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Phân trang */}
        {list.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-muted-foreground">
              Hiển thị <b className="text-foreground">{(cur - 1) * pageSize + 1}–{Math.min(cur * pageSize, list.length)}</b> trong{" "}
              <b className="text-foreground">{list.length}</b> tin
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={cur === 1}
                onClick={() => setPage(cur - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Trang trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    "h-9 min-w-9 rounded-full px-2 text-[13px] font-semibold tabular-nums cursor-pointer",
                    n === cur ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={cur === pages}
                onClick={() => setPage(cur + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Trang sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
