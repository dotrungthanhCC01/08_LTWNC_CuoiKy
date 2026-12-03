"use client";

import { LISTING_PLACEHOLDER } from "@/features/listings/api/listings.api";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Armchair,
  Check,
  Droplets,
  Home,
  ImagePlus,
  MapPin,
  MessageSquareText,
  Phone,
  ShieldAlert,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useBeProperty } from "@/features/properties/api/properties.api";
import {
  EVIDENCE_ACCEPT,
  EVIDENCE_MAX_BYTES,
  EVIDENCE_MAX_FILES,
  MAINTENANCE_CATEGORY_LABEL,
  PENALTY_ACTION_META,
  REPORT_STATUS_META,
  type MaintenanceCategory,
  type MaintenanceRequest,
} from "@/features/maintenance/api/maintenance.api";
import { StatusPill } from "@/features/rental/components/RentalUi";
import type { Tone } from "@/features/rental/lib/labels";
import { cn } from "@/lib/utils";

/**
 * Giao diện bảo trì dùng chung cho Người thuê, Chủ trọ và Admin.
 * Luồng: Người thuê gửi yêu cầu → Chủ trọ xác nhận (không cần hẹn lịch) → Đợi sửa chữa
 *        → Người thuê xác nhận đã được sửa. Chủ trọ không xác nhận / không sửa → Người thuê báo cáo kèm ảnh
 *        → Admin bác bỏ hoặc cảnh cáo. Cảnh cáo: chủ trọ phải sửa xong mới được đăng tin, rút tiền tiếp.
 */

const FALLBACK_IMG = LISTING_PLACEHOLDER;

export const CATEGORY_ICON: Record<MaintenanceCategory, LucideIcon> = {
  ELECTRIC: Zap,
  WATER: Droplets,
  FURNITURE: Armchair,
  OTHER: Wrench,
};

export const fmtDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";

/** Thời gian tương đối ngắn cho danh sách: "5 phút trước", "2 ngày trước", quá 7 ngày thì hiện ngày */
export const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
};

export const CategoryChip = ({ category, className }: { category: MaintenanceCategory; className?: string }) => {
  const Icon = CATEGORY_ICON[category];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
        className,
      )}
    >
      <Icon className="h-3 w-3" /> {MAINTENANCE_CATEGORY_LABEL[category]}
    </span>
  );
};

/** Ảnh đại diện BĐS (lấy từ tin đăng) */
export const ListingThumb = ({ listingId, className }: { listingId: string; className?: string }) => {
  const p = useBeProperty(listingId).data;
  return (
    <img
      src={p?.thumbnailUrl || p?.images?.[0] || FALLBACK_IMG}
      alt=""
      className={cn("shrink-0 rounded-lg bg-zinc-100 object-cover dark:bg-zinc-800", className)}
    />
  );
};

/** Khối thông tin BĐS cần sửa: ảnh + tên + địa chỉ + giá */
export const ListingBrief = ({ listingId, title, href }: { listingId: string; title: string; href?: string }) => {
  const p = useBeProperty(listingId).data;
  return (
    <div className="flex gap-3 rounded-2xl border border-zinc-200/80 p-2.5 dark:border-zinc-800">
      <ListingThumb listingId={listingId} className="h-[72px] w-24" />
      <div className="min-w-0 flex-1 py-0.5">
        <p className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
          <Home className="h-3 w-3" /> Bất động sản cần sửa
        </p>
        <p className="mt-0.5 truncate text-[14px] font-bold text-zinc-900 dark:text-white">{title}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-zinc-500">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{p ? [p.address, p.district, p.city].filter(Boolean).join(", ") : "Đang tải địa chỉ…"}</span>
        </p>
        {href && (
          <Link href={href} className="mt-0.5 inline-block text-[11.5px] font-semibold text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:hover:text-white">
            Xem tin đăng
          </Link>
        )}
      </div>
    </div>
  );
};

// ─── Tiến trình ─────────────────────────────────────────────────────────────
type StepState = "done" | "current" | "todo" | "alert";

const stepsOf = (r: MaintenanceRequest): { label: string; at?: string | null; state: StepState }[] => {
  const confirmed = !!r.confirmedAt || r.status === "WAITING_REPAIR" || r.status === "COMPLETED";
  const done = r.status === "COMPLETED";
  const steps: { label: string; at?: string | null; state: StepState }[] = [
    { label: "Gửi yêu cầu", at: r.createdAt, state: "done" },
    { label: "Chủ trọ xác nhận", at: r.confirmedAt, state: confirmed ? "done" : r.status === "PENDING_LANDLORD" ? "current" : "todo" },
    { label: "Đợi sửa chữa", state: done ? "done" : confirmed && r.status === "WAITING_REPAIR" ? "current" : "todo" },
    { label: "Đã được sửa", at: r.completedAt, state: done ? "done" : "todo" },
  ];
  if (r.latestReport) {
    const open = r.latestReport.status === "OPEN";
    // Báo cáo chen vào sau bước cuối cùng đã đi qua
    const at = steps.findIndex((s) => s.state !== "done");
    steps.splice(at < 0 ? steps.length : at, 0, {
      label: open ? "Admin đang xem xét" : r.latestReport.status === "RESOLVED" ? "Admin đã cảnh cáo" : "Admin đã bác bỏ",
      at: open ? r.latestReport.createdAt : r.latestReport.handledAt,
      state: open ? "alert" : "done",
    });
    if (open) steps.forEach((s) => s.state === "current" && (s.state = "todo"));
  }
  return steps;
};

const DOT: Record<StepState, string> = {
  done: "bg-emerald-500 text-white",
  current: "bg-zinc-900 text-white ring-4 ring-zinc-900/10 dark:bg-white dark:text-zinc-900 dark:ring-white/15",
  alert: "bg-rose-500 text-white ring-4 ring-rose-500/15",
  todo: "bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500",
};

export const MaintenanceSteps = ({ req }: { req: MaintenanceRequest }) => {
  const steps = stepsOf(req);
  return (
    <ol className="flex items-start">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
          {i > 0 && (
            <span
              className={cn(
                "absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2",
                s.state === "todo" ? "bg-zinc-200 dark:bg-zinc-800" : "bg-emerald-500",
              )}
            />
          )}
          <span className={cn("relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", DOT[s.state])}>
            {s.state === "done" ? <Check className="h-3.5 w-3.5" /> : s.state === "alert" ? <ShieldAlert className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className={cn("mt-1.5 px-1 text-[11.5px] font-semibold leading-tight", s.state === "todo" ? "text-zinc-400" : "text-zinc-800 dark:text-zinc-100")}>
            {s.label}
          </span>
          {s.at && s.state !== "todo" && <span className="mt-0.5 text-[10.5px] tabular-nums text-zinc-400">{fmtDateTime(s.at)}</span>}
        </li>
      ))}
    </ol>
  );
};

// ─── Dòng trong danh sách ───────────────────────────────────────────────────
/** Một yêu cầu = một dòng gọn: ảnh BĐS, tên + danh mục, mô tả 1 dòng, trạng thái + thời gian. Bấm để xem chi tiết. */
export const RequestRow = ({
  req,
  status,
  meta,
  onClick,
  className,
}: {
  req: MaintenanceRequest;
  status: { label: string; tone: Tone };
  /** Dòng phụ (vd. tên người thuê / chủ trọ) */
  meta?: ReactNode;
  onClick: () => void;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer",
      className,
    )}
  >
    <ListingThumb listingId={req.listingId} className="h-12 w-16" />
    <span className="min-w-0 flex-1">
      <span className="flex min-w-0 items-center gap-2">
        <CategoryChip category={req.category} />
        <span className="truncate text-[13.5px] font-bold text-zinc-900 dark:text-white">{req.listingTitle}</span>
      </span>
      <span className="mt-0.5 block truncate text-[12.5px] text-zinc-500 dark:text-zinc-400">{req.description}</span>
      {meta && <span className="mt-0.5 block truncate text-[11.5px] text-zinc-400">{meta}</span>}
    </span>
    <span className="flex shrink-0 flex-col items-end gap-1">
      <StatusPill label={status.label} tone={status.tone} />
      <span className="text-[11px] tabular-nums text-zinc-400">{ago(req.updatedAt ?? req.createdAt)}</span>
    </span>
  </button>
);

// ─── Chi tiết ───────────────────────────────────────────────────────────────
export interface Person {
  label: string;
  name?: string;
  phone?: string | null;
}

const Block = ({ icon: Icon, title, children, tone = "neutral" }: { icon: LucideIcon; title: string; children: ReactNode; tone?: "neutral" | "info" | "danger" }) => (
  <div
    className={cn(
      "rounded-2xl px-4 py-3 text-[13px]",
      tone === "danger"
        ? "bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-100"
        : tone === "info"
          ? "bg-sky-50 text-sky-900 dark:bg-sky-950/30 dark:text-sky-100"
          : "bg-zinc-50 text-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-100",
    )}
  >
    <p className="mb-1 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide opacity-70">
      <Icon className="h-3.5 w-3.5" /> {title}
    </p>
    <div className="leading-relaxed">{children}</div>
  </div>
);

/** Nội dung chi tiết dùng chung: BĐS, tiến trình, sự cố, phản hồi chủ trọ, báo cáo Admin */
export const MaintenanceDetailBody = ({
  req,
  people = [],
  listingHref,
  reportLabel = "Báo cáo gửi Admin",
}: {
  req: MaintenanceRequest;
  people?: Person[];
  listingHref?: string;
  reportLabel?: string;
}) => {
  const rp = req.latestReport;
  return (
    <div className="space-y-4">
      <ListingBrief listingId={req.listingId} title={req.listingTitle} href={listingHref} />

      <div className="rounded-2xl border border-zinc-200/80 px-3 py-4 dark:border-zinc-800">
        <MaintenanceSteps req={req} />
      </div>

      {people.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {people.map((p) => (
            <div key={p.label} className="rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-800/50">
              <p className="text-[11px] text-zinc-400">{p.label}</p>
              <p className="truncate text-[13px] font-semibold text-zinc-900 dark:text-white">{p.name ?? "Đang tải…"}</p>
              {p.phone && (
                <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1 text-[12px] tabular-nums text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                  <Phone className="h-3 w-3" /> {p.phone}
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      <Block icon={CATEGORY_ICON[req.category]} title={`Sự cố · ${MAINTENANCE_CATEGORY_LABEL[req.category]}`}>
        <p className="whitespace-pre-line">{req.description}</p>
      </Block>

      {req.landlordNote && (
        <Block icon={MessageSquareText} title="Phản hồi của chủ trọ" tone="info">
          {req.landlordNote}
        </Block>
      )}

      {req.warnedAt && req.status !== "COMPLETED" && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12.5px] text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Chủ trọ đã bị <b>cảnh cáo</b> vì yêu cầu này. Chủ trọ bị khóa đăng tin và rút tiền cho tới khi người thuê xác nhận đã được sửa.
          </span>
        </div>
      )}

      {rp && (
        <Block icon={AlertTriangle} title={reportLabel} tone="danger">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            <StatusPill label={REPORT_STATUS_META[rp.status].label} tone={REPORT_STATUS_META[rp.status].tone} />
            {rp.status === "RESOLVED" && <StatusPill label={PENALTY_ACTION_META[rp.penaltyAction].label} tone={PENALTY_ACTION_META[rp.penaltyAction].tone} />}
          </div>
          <p>
            <b>Lý do:</b> “{rp.reason}”
          </p>
          {rp.evidenceUrls?.length > 0 && <EvidenceGallery urls={rp.evidenceUrls} />}
          {rp.adminNote && (
            <p className="mt-1">
              <b>Kết luận của Admin:</b> {rp.adminNote}
            </p>
          )}
        </Block>
      )}
    </div>
  );
};

// ─── Ảnh bằng chứng ────────────────────────────────────────────────────────
/** Ảnh bằng chứng của báo cáo: lưới ảnh nhỏ, bấm để xem lớn */
export const EvidenceGallery = ({ urls }: { urls: string[] }) => {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="mt-2 flex flex-wrap gap-2">
        {urls.map((u, i) => (
          <button key={u} type="button" onClick={() => setOpen(u)} className="cursor-zoom-in overflow-hidden rounded-lg ring-1 ring-rose-200 dark:ring-rose-900/60">
            <img src={u} alt={`Ảnh bằng chứng ${i + 1}`} className="h-16 w-16 object-cover" />
          </button>
        ))}
      </div>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4" onClick={() => setOpen(null)} role="dialog" aria-label="Ảnh bằng chứng">
          <img src={open} alt="Ảnh bằng chứng" className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain" />
        </div>
      )}
    </>
  );
};

/** Chọn 1–5 ảnh bằng chứng (jpg/png/webp, ≤ 5 MB), có ảnh xem trước và nút bỏ từng ảnh */
export const EvidencePicker = ({
  files,
  onChange,
  onError,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  onError: (message: string) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const bad = picked.find((f) => !EVIDENCE_ACCEPT.split(",").includes(f.type));
    if (bad) return onError("Chỉ nhận ảnh JPG, PNG hoặc WEBP");
    if (picked.some((f) => f.size > EVIDENCE_MAX_BYTES)) return onError("Mỗi ảnh tối đa 5 MB");
    const next = [...files, ...picked];
    if (next.length > EVIDENCE_MAX_FILES) onError(`Tối đa ${EVIDENCE_MAX_FILES} ảnh`);
    onChange(next.slice(0, EVIDENCE_MAX_FILES));
  };

  return (
    <div className="flex flex-wrap gap-2">
      {previews.map((u, i) => (
        <div key={u} className="relative h-20 w-20 overflow-hidden rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-700">
          <img src={u} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(files.filter((_, j) => j !== i))}
            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
            aria-label="Bỏ ảnh"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
      {files.length < EVIDENCE_MAX_FILES && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-zinc-300 text-[11px] font-semibold text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
        >
          <ImagePlus className="h-5 w-5" />
          Thêm ảnh
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={EVIDENCE_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
};

/** Khung hộp thoại: tiêu đề + nội dung cuộn + chân chứa nút thao tác */
export const MaintenanceDialogFrame = ({
  title,
  subtitle,
  status,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  status?: { label: string; tone: Tone };
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="flex max-h-[88vh] flex-col">
    <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[17px] font-bold text-zinc-900 dark:text-white">{title}</h3>
          {status && <StatusPill label={status.label} tone={status.tone} />}
        </div>
        {subtitle && <p className="mt-0.5 text-[12px] text-zinc-500">{subtitle}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        aria-label="Đóng"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
    <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
    {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-100 px-6 py-4 dark:border-zinc-800">{footer}</div>}
  </div>
);

export const mBtn = {
  primary:
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-zinc-900 px-5 text-[13px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer",
  success:
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer",
  danger:
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer",
  dangerGhost:
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-[13px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer",
  ghost:
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-zinc-100 px-5 text-[13px] font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer",
};

export const mInput =
  "w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[13px] outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/70 dark:focus:border-white";
