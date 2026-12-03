"use client";

import { useState } from "react";
import { Check, X, MapPin, Ruler, Wallet, Clock, Mail, Loader2, MessageSquareWarning, ImageOff, Search, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAdminListings, useReviewDecision, type ReviewItem } from "@/features/admin/api/admin.api";
import { CustomSelect } from "@/components/ui/select";
import { APPROVAL_LABEL, APPROVAL_PILL, formatVnd } from "@/features/landlord/lib/landlordStats";
import { Avatar, Empty, PageHeader, Tabs, btnDanger, btnGhost, btnPrimary, fmtDateTime, labelCls, panel } from "@/features/admin/components/AdminUi";
import { ApiError, getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

type TabKey = "PENDING_REVIEW" | "REJECTED" | "APPROVED";
const QUICK_REASONS = [
  "Ảnh không rõ ràng hoặc không đúng với phòng",
  "Giá thuê / tiền cọc không hợp lý",
  "Địa chỉ hoặc vị trí trên bản đồ không chính xác",
  "Mô tả thiếu thông tin quan trọng",
  "Nội dung vi phạm quy định đăng tin",
  "Tin trùng lặp với tin đã đăng",
];

const RejectDialog = ({ item, onClose }: { item: ReviewItem; onClose: () => void }) => {
  const decide = useReviewDecision();
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const submit = () => {
    const r = reason.trim();
    if (r.length < 5) return setErr("Nhập lý do từ chối (ít nhất 5 ký tự) để chủ trọ biết cần sửa gì.");
    decide.mutate(
      { id: item.listing.id, action: "reject", reason: r },
      {
        onSuccess: () => {
          toast.success("Đã từ chối tin", { description: `Đã gửi lý do cho chủ trọ ${item.owner.fullName}` });
          onClose();
        },
        onError: (e) => {
          if (staleDecision(e)) return onClose();
          setErr(getErrorMessage(e));
        },
      },
    );
  };

  return (
    <div>
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-[17px] font-semibold">Từ chối tin đăng</h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          “{item.listing.title}” · Lý do sẽ hiện cho chủ trọ <b>{item.owner.fullName}</b>
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        <div>
          <p className={labelCls}>Lý do thường gặp</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason((prev) => (prev.includes(r) ? prev : prev ? `${prev}; ${r}` : r))}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-[12px] hover:border-foreground/40 cursor-pointer"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={cn(labelCls, "flex justify-between")}>
            Lý do từ chối * <span className="tabular-nums">{reason.length}/500</span>
          </label>
          <textarea
            autoFocus
            rows={4}
            maxLength={500}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setErr(null);
            }}
            placeholder="VD: Ảnh phòng bị mờ, vui lòng tải lại ảnh chụp rõ phòng ngủ và nhà vệ sinh."
            className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13.5px] outline-none focus:border-foreground"
          />
        </div>
        {err && <p className="rounded-xl bg-[#F1DDD5] px-3.5 py-2.5 text-[12.5px] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]">{err}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} className={btnGhost}>
          Hủy
        </button>
        <button type="button" onClick={submit} disabled={decide.isPending} className={btnDanger}>
          {decide.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Từ chối tin
        </button>
      </div>
    </div>
  );
};

/** Ảnh của tin: link presigned của BE (hạn 15 phút, danh sách tự tải lại mỗi 10 phút) */
const ReviewImg = ({ src, small, className }: { src: string; small?: boolean; className?: string }) => {
  const [broken, setBroken] = useState(false);
  if (broken)
    return (
      <div title="Không tải được ảnh" className={cn("flex h-full w-full flex-col items-center justify-center gap-1.5 text-center text-muted-foreground", className)}>
        <ImageOff className={small ? "h-4 w-4" : "h-7 w-7"} />
        {!small && <span className="px-6 text-[12px]">Không tải được ảnh, bấm Làm mới để lấy lại liên kết.</span>}
      </div>
    );
  return <img src={src} alt="" onError={() => setBroken(true)} className={cn("h-full w-full object-cover", className)} />;
};

const NOT_FOUND = (e: unknown) => e instanceof ApiError && (e.status === 404 || e.code === "LISTING_NOT_FOUND");

/** Tin đã được quản trị viên khác xử lý / chủ trọ đã xóa: báo rồi để danh sách tự tải lại */
const staleDecision = (e: unknown) => {
  if (e instanceof ApiError && e.code === "LISTING_ALREADY_REVIEWED") {
    toast.info("Tin này đã được xử lý", { description: "Một quản trị viên khác vừa duyệt hoặc từ chối tin." });
    return true;
  }
  if (NOT_FOUND(e)) {
    toast.info("Tin không còn tồn tại", { description: "Chủ trọ đã xóa tin này." });
    return true;
  }
  return false;
};

const Detail = ({ item, onReject }: { item: ReviewItem; onReject: () => void }) => {
  const decide = useReviewDecision();
  const [err, setErr] = useState<string | null>(null);
  const [img, setImg] = useState(0);
  const p = item.listing;
  const images = p.images.filter((u) => !u.includes("listing-placeholder"));
  const pending = p.approvalStatus === "PENDING_REVIEW";

  const approve = () => {
    setErr(null);
    decide.mutate(
      { id: p.id, action: "approve" },
      {
        onSuccess: () => toast.success("Đã duyệt tin", { description: "Tin đã hiển thị công khai." }),
        onError: (e) => {
          if (staleDecision(e)) return;
          setErr(getErrorMessage(e));
        },
      },
    );
  };

  return (
    <div className={cn(panel, "overflow-hidden")}>
      {/* Ảnh */}
      <div className="relative aspect-[16/8] bg-secondary">
        {images.length ? (
          <ReviewImg key={images[img] ?? images[0]} src={images[img] ?? images[0]} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="h-7 w-7" />
            <span className="text-[12.5px]">Tin chưa có ảnh</span>
          </div>
        )}
        {p.approvalStatus && (
          <span className={cn("absolute left-4 top-4 rounded-md px-3 py-1 text-[11.5px] font-semibold", APPROVAL_PILL[p.approvalStatus])}>
            {APPROVAL_LABEL[p.approvalStatus]}
          </span>
        )}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-3 flex gap-1.5">
            {images.map((u, i) => (
              <button key={u} onClick={() => setImg(i)} className={cn("h-12 w-16 overflow-hidden rounded-lg ring-2 cursor-pointer", i === img ? "ring-white" : "ring-transparent opacity-70")}>
                <ReviewImg key={u} src={u} small className="bg-secondary" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-5 p-6">
        <div>
          <p className="text-[11.5px] uppercase tracking-wider text-muted-foreground">{p.propertyTypeLabel}</p>
          <h2 className="mt-1 text-[22px] font-medium leading-tight tracking-tight">{p.title}</h2>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <MapPin className="h-4 w-4" /> {p.address}, {p.district}, {p.city}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: Wallet, label: "Giá thuê / tháng", value: formatVnd(p.priceVnd) },
            { icon: Wallet, label: "Tiền cọc", value: formatVnd(p.depositAmountVnd) },
            { icon: Ruler, label: "Diện tích", value: `${p.area} m²` },
            { icon: Clock, label: pending ? "Gửi duyệt" : "Cập nhật", value: fmtDateTime(item.submittedAt) },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-background px-4 py-3">
              <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                <s.icon className="h-3.5 w-3.5" /> {s.label}
              </p>
              <p className="mt-1 text-[13.5px] font-semibold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>

        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">Mô tả</p>
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed">{p.description || "Chủ trọ chưa nhập mô tả."}</p>
        </div>

        {p.amenities.length > 0 && (
          <div>
            <p className="mb-2 text-[12px] font-semibold text-muted-foreground">Tiện ích ({p.amenities.length})</p>
            <div className="flex flex-wrap gap-2">
              {p.amenities.map((a) => (
                <span key={a} className="rounded-full bg-background px-3 py-1 text-[12px]">
                  {a}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 rounded-2xl bg-background p-3.5">
          <Avatar name={item.owner.fullName} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">{item.owner.fullName}</p>
            <p className="flex items-center gap-1 truncate text-[12px] text-muted-foreground">
              <Mail className="h-3.5 w-3.5" /> {item.owner.email}
            </p>
          </div>
          <span className="text-[11.5px] text-muted-foreground">Chủ trọ</span>
        </div>

        {p.approvalStatus === "REJECTED" && p.rejectReason && (
          <p className="flex items-start gap-2 rounded-2xl bg-[#F1DDD5] px-4 py-3 text-[12.5px] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]">
            <MessageSquareWarning className="mt-px h-4 w-4 shrink-0" />
            <span>
              <b>Lý do từ chối:</b> {p.rejectReason}
            </span>
          </p>
        )}
        {err && <p className="rounded-xl bg-[#F1DDD5] px-3.5 py-2.5 text-[12.5px] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]">{err}</p>}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-5">
          {pending ? (
            <>
              <button type="button" onClick={onReject} disabled={decide.isPending} className={btnDanger}>
                <X className="h-4 w-4" /> Từ chối
              </button>
              <button type="button" onClick={approve} disabled={decide.isPending} className={btnPrimary}>
                {decide.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Duyệt tin
              </button>
            </>
          ) : (
            <p className="text-[12.5px] text-muted-foreground">
              Đã xử lý · Chủ trọ sửa tin thì tin quay lại hàng đợi duyệt.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const RefreshButton = ({ busy, onClick }: { busy: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={busy}
    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-card px-4 text-[13px] font-medium transition-colors hover:bg-secondary disabled:cursor-wait cursor-pointer"
  >
    <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} /> Làm mới
  </button>
);

type SortKey = "newest" | "oldest";
const PAGE_SIZES = [5, 10];

/** Quản lý tin đăng: GET /admin/listings + duyệt / từ chối (POST /admin/listings/:id/approve|reject) */
export const AdminListingsPage = () => {
  const q = useAdminListings();
  const [tab, setTab] = useState<TabKey>("PENDING_REVIEW");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<ReviewItem | null>(null);
  const [kw, setKw] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(1);

  const all = q.items;

  const byTab = (k: TabKey) => all.filter((i) => i.listing.approvalStatus === k);
  const k = kw.trim().toLowerCase();
  const list = byTab(tab)
    .filter((i) => !k || [i.listing.title, i.owner.fullName, i.owner.email, i.listing.district].some((v) => v?.toLowerCase().includes(k)))
    .sort((a, b) => (sort === "newest" ? b.submittedAt.localeCompare(a.submittedAt) : a.submittedAt.localeCompare(b.submittedAt)));

  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, totalPages);
  const pageItems = list.slice((cur - 1) * pageSize, cur * pageSize);
  const selected = pageItems.find((i) => i.listing.id === selectedId) ?? pageItems[0];

  const resetPage = () => {
    setPage(1);
    setSelectedId(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý tin đăng"
        desc="Duyệt hoặc từ chối sản phẩm chủ trọ gửi lên trước khi hiển thị công khai"
        actions={
          <RefreshButton
            busy={q.isFetching}
            onClick={() =>
              q.refetch().then((r) => (r.isError ? toast.error("Không tải được danh sách tin") : toast.success("Đã làm mới danh sách")))
            }
          />
        }
      />

      <Tabs
        value={tab}
        onChange={(t) => {
          setTab(t);
          resetPage();
        }}
        items={[
          { key: "PENDING_REVIEW", label: "Chờ duyệt", count: byTab("PENDING_REVIEW").length, alert: true },
          { key: "REJECTED", label: "Đã từ chối", count: byTab("REJECTED").length },
          { key: "APPROVED", label: "Đã duyệt", count: byTab("APPROVED").length },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-full bg-card px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={kw}
            onChange={(e) => {
              setKw(e.target.value);
              resetPage();
            }}
            placeholder="Tìm theo tên tin, chủ trọ, quận huyện"
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
          />
        </label>
        <CustomSelect
          className="w-40"
          value={sort}
          onChange={(v) => {
            setSort(v as SortKey);
            resetPage();
          }}
          options={[
            { value: "newest", label: "Mới nhất" },
            { value: "oldest", label: "Cũ nhất" },
          ]}
        />
        <CustomSelect
          className="w-32"
          value={String(pageSize)}
          onChange={(v) => {
            setPageSize(Number(v));
            resetPage();
          }}
          options={PAGE_SIZES.map((n) => ({ value: String(n), label: `${n} / trang` }))}
        />
      </div>

      {q.isLoading ? (
        <div className={cn(panel, "flex h-48 items-center justify-center gap-2 text-[13px] text-muted-foreground")}>
          <Loader2 className="h-4 w-4 animate-spin" /> Đang tải tin đăng…
        </div>
      ) : q.isError ? (
        <Empty>
          Không tải được danh sách tin.{" "}
          <button type="button" onClick={() => q.refetch()} className="font-semibold underline cursor-pointer">
            Thử lại
          </button>
        </Empty>
      ) : list.length === 0 ? (
        <Empty>
          {k ? "Không có tin nào khớp từ khóa." : tab === "PENDING_REVIEW" ? "Không còn tin nào chờ duyệt 🎉" : "Chưa có tin nào ở mục này."}
        </Empty>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
          <div className={cn(panel, "flex flex-col p-2 xl:sticky xl:top-[88px] xl:self-start")}>
            <ul className="space-y-1">
              {pageItems.map((i) => {
                const p = i.listing;
                const active = selected?.listing.id === p.id;
                const cover = p.images.find((u) => !u.includes("listing-placeholder"));
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className={cn("flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer", active ? "bg-secondary" : "hover:bg-background")}
                    >
                      <span className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary">
                        {cover ? (
                          <ReviewImg key={cover} src={cover} small />
                        ) : (
                          <ImageOff className="h-5 w-5 text-muted-foreground" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{p.title}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">
                          {i.owner.fullName} · {p.district}
                        </span>
                        <span className="flex items-center gap-2 text-[11.5px] tabular-nums text-muted-foreground">
                          {fmtDateTime(i.submittedAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 flex items-center justify-between border-t border-border px-2 pt-3 pb-1 text-[12px] text-muted-foreground">
              <span className="tabular-nums">
                {(cur - 1) * pageSize + 1}–{Math.min(cur * pageSize, list.length)} / {list.length} tin
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={cur <= 1}
                  onClick={() => {
                    setPage(cur - 1);
                    setSelectedId(null);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-background disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center font-semibold tabular-nums text-foreground">
                  {cur} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={cur >= totalPages}
                  onClick={() => {
                    setPage(cur + 1);
                    setSelectedId(null);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-background disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
          {selected && <Detail key={selected.listing.id} item={selected} onReject={() => setRejecting(selected)} />}
        </div>
      )}

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)} className="max-w-xl">
        {rejecting && <RejectDialog item={rejecting} onClose={() => setRejecting(null)} />}
      </Dialog>
    </div>
  );
};
