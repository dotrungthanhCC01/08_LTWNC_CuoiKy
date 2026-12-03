"use client";

import { LISTING_PLACEHOLDER } from "@/features/listings/api/listings.api";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  Flag,
  Home,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Ruler,
  Search,
  ShieldAlert,
  Undo2,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useCancelMoveOut, useMyDeposits, useRequestMoveOut, type RentalDeposit } from "@/features/rental/api/rental.api";
import { useBeProperty } from "@/features/properties/api/properties.api";
import { usePublicUser } from "@/features/user/api/public-user.api";
import { useOpenConversation } from "@/features/chat/api/chat.api";
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_CATEGORY_LABEL,
  TENANT_MAINTENANCE_STATUS,
  useCompleteMaintenance,
  useCreateMaintenance,
  useMyMaintenance,
  useReportMaintenance,
  type MaintenanceCategory,
  type MaintenanceRequest,
  type MaintenanceStatus,
} from "@/features/maintenance/api/maintenance.api";
import {
  CATEGORY_ICON,
  EvidencePicker,
  ListingBrief,
  MaintenanceDetailBody,
  MaintenanceDialogFrame,
  RequestRow,
  mBtn,
  mInput,
} from "@/features/maintenance/components/MaintenanceUi";
import { Pagination } from "@/features/rental/components/PaymentTable";
import { useTablePaging } from "@/hooks/useTablePaging";
import { dt, shortId, vnd } from "@/features/rental/lib/labels";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { RefreshButton } from "@/components/common/RefreshButton";

const card = "rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs";
const FALLBACK_IMG = LISTING_PLACEHOLDER;

const QUICK_REPORT_REASONS = [
  "Chủ trọ không xác nhận yêu cầu sửa chữa trong thời gian dài",
  "Chủ trọ đã xác nhận nhưng không cho thợ đến sửa",
  "Sự cố ảnh hưởng sinh hoạt nhưng chủ trọ từ chối khắc phục",
];

/** Nhóm trạng thái cho bộ lọc danh sách */
/** Yêu cầu đã khiến chủ trọ bị cảnh cáo: nhãn riêng để người thuê biết cần xác nhận "Đã được sửa" đúng yêu cầu này */
const tenantStatusOf = (r: MaintenanceRequest) =>
  r.warnedAt && r.status === "WAITING_REPAIR" ? { label: "Chủ trọ bị cảnh cáo · chờ sửa", tone: "danger" as const } : TENANT_MAINTENANCE_STATUS[r.status];

const ACTIVE: MaintenanceStatus[] = ["PENDING_LANDLORD", "WAITING_REPAIR", "REPORTED"];
type Filter = "active" | "done" | "all";
const FILTERS: {
  key: Filter;
  label: string;
  match: (s: MaintenanceStatus) => boolean;
}[] = [
  { key: "active", label: "Đang xử lý", match: (s) => ACTIVE.includes(s) },
  { key: "done", label: "Đã xong", match: (s) => !ACTIVE.includes(s) },
  { key: "all", label: "Tất cả", match: () => true },
];

type Mode = { kind: "create" } | { kind: "view"; id: string } | { kind: "complete"; id: string } | { kind: "report"; id: string } | { kind: "move-out" };

/** Đơn đã nhận phòng và chưa trả phòng, mới nhất trước — mỗi đơn là một nơi đang thuê */
const rentedOf = (deposits: RentalDeposit[] | undefined) =>
  (deposits ?? [])
    .filter((d) => (d.status === "RELEASED" || d.status === "WITHDRAWN") && !d.movedOutAt)
    .sort((a, b) => (b.releasedAt ?? b.createdAt).localeCompare(a.releasedAt ?? a.createdAt));

/**
 * Quản lý BĐS của người thuê (dữ liệu thật từ đơn đặt cọc đã nhận phòng) + yêu cầu bảo trì (API rental):
 *   Gửi yêu cầu → Đợi chủ trọ xác nhận → Đợi sửa chữa → Xác nhận đã được sửa.
 *   Chủ trọ không xác nhận / không sửa → Báo cáo Admin.
 */
export const MyPropertiesPage = () => {
  const { user } = useAuth();
  const deposits = useMyDeposits(!!user);
  const rentals = rentedOf(deposits.data);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const current = rentals.find((d) => d.id === selectedId) ?? rentals[0];

  // Chỉ yêu cầu sửa chữa của nhà đang chọn (đúng đơn thuê): nhà đã trả phòng thì yêu cầu cũ không hiện nữa
  const maintenanceQuery = useMyMaintenance(current ? { listingId: current.listingId } : undefined, !!user && !!current);
  const requests = current ? (maintenanceQuery.data ?? []).filter((r) => r.depositId === current.id) : [];
  const [filter, setFilter] = useState<Filter>("active");
  const list = requests.filter((r) => FILTERS.find((f) => f.key === filter)!.match(r.status));
  const p = useTablePaging(list, `${filter}|${current?.id}`, 5);

  const [mode, setMode] = useState<Mode | null>(null);
  const close = () => setMode(null);
  const target = mode && "id" in mode ? requests.find((r) => r.id === mode.id) : undefined;

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 py-4 animate-in fade-in duration-300">
      <div>
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white">Quản lý Bất động sản</h1>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Nhà bạn đang thuê và các yêu cầu sửa chữa gửi tới chủ trọ</p>
      </div>

      {/* ── Thuê nhiều nơi: dải chọn nhà ── */}
      {rentals.length > 1 && (
        <section>
          <p className="mb-2 text-[12px] font-semibold text-zinc-500">Bạn đang thuê {rentals.length} nơi — chọn nhà để xem và gửi yêu cầu</p>
          <div className="flex gap-2.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
            {rentals.map((d) => (
              <RentalChip key={d.id} d={d} active={d.id === current?.id} onClick={() => setSelectedId(d.id)} />
            ))}
          </div>
        </section>
      )}

      {/* ── Nhà đang thuê ── */}
      {deposits.isLoading ? (
        <div className={cn(card, "h-[300px] animate-pulse bg-zinc-100 dark:bg-zinc-800/60")} />
      ) : current ? (
        <CurrentHome
          key={current.id}
          d={current}
          openMaintenance={requests.filter((r) => ACTIVE.includes(r.status)).length}
          onReport={() => setMode({ kind: "create" })}
          onMoveOut={() => setMode({ kind: "move-out" })}
        />
      ) : (
        <section className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
            <Home className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[15px] font-bold text-zinc-900 dark:text-white">Bạn chưa thuê nhà nào</p>
            <p className="mt-1 max-w-md text-[12.5px] text-zinc-500">
              Sau khi đặt cọc và bấm <b>“Đã nhận phòng”</b> (hoặc tự động sau 3 ngày), nhà bạn thuê sẽ hiện ở đây để gửi yêu cầu sửa chữa.
            </p>
          </div>
          <Link
            href="/properties?type=rent"
            className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-900 px-5 text-[13px] font-semibold text-white no-underline dark:bg-white dark:text-zinc-900"
          >
            <Search className="h-4 w-4" /> Tìm phòng cho thuê
          </Link>
        </section>
      )}

      {/* ── Yêu cầu sửa chữa của nhà đang thuê: danh sách gọn, bấm để xem chi tiết (không thuê nhà nào thì ẩn) ── */}
      {current && (
        <section className={cn(card, "p-5")}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-extrabold text-zinc-900 dark:text-white">Yêu cầu sửa chữa</h2>
              <p className="text-[12px] text-zinc-400">Bấm vào một yêu cầu để xem tiến trình và thao tác</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RefreshButton keys={[["maintenance"], ["rental"], ["properties", "detail"]]} />
              {FILTERS.map((f) => {
                const n = requests.filter((r) => f.match(r.status)).length;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "h-9 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors cursor-pointer",
                      filter === f.key
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300",
                    )}
                  >
                    {f.label}
                    {n > 0 && <span className="ml-1 opacity-60">{n}</span>}
                  </button>
                );
              })}
              {current && !current.moveOutRequestedAt && (
                <button type="button" onClick={() => setMode({ kind: "create" })} className={cn(mBtn.primary, "h-9 px-4 text-[12.5px]")}>
                  <Plus className="h-4 w-4" /> Tạo yêu cầu
                </button>
              )}
            </div>
          </div>

          {maintenanceQuery.isLoading ? (
            <div className="flex items-center justify-center py-10 text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center gap-2 border-t border-zinc-100 py-10 text-center dark:border-zinc-800">
              <Wrench className="h-6 w-6 text-zinc-300" />
              <p className="text-[13px] text-zinc-400">{requests.length === 0 ? "Bạn chưa gửi yêu cầu sửa chữa nào." : "Không có yêu cầu nào ở mục này."}</p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
                {p.pageItems.map((req) => (
                  <li key={req.id} className="py-1">
                    <RequestRow req={req} status={tenantStatusOf(req)} onClick={() => setMode({ kind: "view", id: req.id })} />
                  </li>
                ))}
              </ul>
              <Pagination p={p} total={list.length} unit="yêu cầu" />
            </>
          )}
        </section>
      )}

      <Dialog open={!!mode} onOpenChange={(o) => !o && close()} className="max-w-xl">
        {mode?.kind === "create" && current && <CreateRequest rental={current} onClose={close} />}
        {mode?.kind === "move-out" && current && <MoveOutRequest rental={current} onClose={close} />}
        {mode?.kind === "view" && target && <TenantDetail req={target} onClose={close} setMode={setMode} />}
        {mode?.kind === "complete" && target && <CompleteRequest req={target} onBack={() => setMode({ kind: "view", id: target.id })} onDone={close} />}
        {mode?.kind === "report" && target && <ReportRequest req={target} onBack={() => setMode({ kind: "view", id: target.id })} onDone={close} />}
      </Dialog>
    </div>
  );
};

/** Gửi yêu cầu: BĐS cần sửa + danh mục (ô chọn có biểu tượng) + mô tả */
const CreateRequest = ({ rental, onClose }: { rental: RentalDeposit; onClose: () => void }) => {
  const create = useCreateMaintenance();
  const [category, setCategory] = useState<MaintenanceCategory>("ELECTRIC");
  const [desc, setDesc] = useState("");
  const valid = desc.trim().length >= 5;

  const submit = async () => {
    try {
      await create.mutateAsync({
        depositId: rental.id,
        category,
        description: desc.trim(),
      });
      toast.success("Đã gửi yêu cầu sửa chữa", {
        description: "Chủ trọ sẽ xác nhận, sau đó yêu cầu chuyển sang Đợi sửa chữa.",
      });
      onClose();
    } catch (err) {
      toastError(err, "Không gửi được yêu cầu sửa chữa");
    }
  };

  return (
    <MaintenanceDialogFrame
      title="Báo sự cố / sửa chữa"
      subtitle="Yêu cầu được gửi tới chủ trọ của nhà bạn đang thuê"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={mBtn.ghost}>
            Hủy
          </button>
          <button type="button" onClick={submit} disabled={!valid || create.isPending} className={mBtn.primary}>
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Gửi yêu cầu
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <ListingBrief listingId={rental.listingId} title={rental.listingTitle} />
        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Danh mục</p>
          <div className="grid grid-cols-4 gap-2">
            {MAINTENANCE_CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICON[c];
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[12px] font-semibold transition-colors cursor-pointer",
                    category === c
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                      : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300",
                  )}
                >
                  <Icon className="h-4 w-4" /> {MAINTENANCE_CATEGORY_LABEL[c]}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-1.5 flex justify-between text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">
            Mô tả sự cố <span className="font-normal tabular-nums text-zinc-400">{desc.length}/2000</span>
          </p>
          <textarea
            rows={4}
            maxLength={2000}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="VD: Bóng đèn phòng ngủ chập chờn rồi tắt hẳn, công tắc có mùi khét."
            className={mInput}
          />
        </div>
      </div>
    </MaintenanceDialogFrame>
  );
};

/** Xác nhận gửi yêu cầu trả phòng — chủ trọ xác nhận thì phòng mở cho người khác thuê */
const MoveOutRequest = ({ rental, onClose }: { rental: RentalDeposit; onClose: () => void }) => {
  const request = useRequestMoveOut();
  const submit = async () => {
    try {
      await request.mutateAsync(rental.id);
      toast.success("Đã gửi yêu cầu trả phòng", {
        description: "Chủ trọ kiểm tra phòng rồi xác nhận. Bạn có thể hủy yêu cầu trước lúc đó.",
      });
      onClose();
    } catch (err) {
      toastError(err, "Không gửi được yêu cầu trả phòng");
    }
  };
  return (
    <MaintenanceDialogFrame
      title="Trả phòng?"
      subtitle="Yêu cầu được gửi tới chủ trọ để xác nhận"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={mBtn.ghost}>
            Quay lại
          </button>
          <button type="button" onClick={submit} disabled={request.isPending} className={mBtn.danger}>
            {request.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Gửi yêu cầu trả phòng
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <ListingBrief listingId={rental.listingId} title={rental.listingTitle} />
        <ul className="list-disc space-y-1 pl-5 text-[12.5px] text-zinc-600 dark:text-zinc-300">
          <li>Chủ trọ xác nhận bạn đã trả phòng thì phòng trở lại trạng thái cho thuê, người khác đặt cọc được.</li>
          <li>Trong lúc chờ xác nhận, bạn không gửi thêm yêu cầu sửa chữa cho phòng này.</li>
          <li>Tiền cọc đã giải ngân cho chủ trọ, trả phòng không hoàn lại tiền cọc.</li>
        </ul>
      </div>
    </MaintenanceDialogFrame>
  );
};

/** Chi tiết + thao tác của người thuê */
const TenantDetail = ({ req, onClose, setMode }: { req: MaintenanceRequest; onClose: () => void; setMode: (m: Mode) => void }) => {
  const landlord = usePublicUser(req.landlordId).data;
  const canComplete = req.status === "WAITING_REPAIR" || req.status === "REPORTED";
  const canReport = req.status === "PENDING_LANDLORD" || req.status === "WAITING_REPAIR";
  const hint =
    req.status === "PENDING_LANDLORD"
      ? "Đang chờ chủ trọ xác nhận. Nếu chủ trọ không phản hồi, bạn có thể báo cáo Admin."
      : req.status === "WAITING_REPAIR"
        ? "Chủ trọ đã xác nhận. Khi sự cố được khắc phục, hãy bấm Xác nhận đã được sửa."
        : req.status === "REPORTED"
          ? "Admin đang xem xét báo cáo. Nếu sự cố đã được sửa, bạn vẫn có thể xác nhận để đóng yêu cầu."
          : null;

  return (
    <MaintenanceDialogFrame
      title="Yêu cầu sửa chữa"
      subtitle={`Mã #${shortId(req.id)} · gửi ${dt(req.createdAt)}`}
      status={tenantStatusOf(req)}
      onClose={onClose}
      footer={
        canComplete || canReport ? (
          <>
            {canReport && (
              <button type="button" onClick={() => setMode({ kind: "report", id: req.id })} className={mBtn.dangerGhost}>
                <Flag className="h-4 w-4" /> Báo cáo Admin
              </button>
            )}
            {canComplete && (
              <button type="button" onClick={() => setMode({ kind: "complete", id: req.id })} className={mBtn.success}>
                <CheckCircle2 className="h-4 w-4" /> Xác nhận đã được sửa
              </button>
            )}
          </>
        ) : undefined
      }
    >
      {hint && <p className="mb-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{hint}</p>}
      <MaintenanceDetailBody
        req={req}
        listingHref={`/properties/${req.listingId}`}
        people={[
          {
            label: "Chủ trọ",
            name: landlord?.fullName,
            phone: landlord?.phone,
          },
        ]}
        reportLabel="Báo cáo của bạn gửi Admin"
      />
    </MaintenanceDialogFrame>
  );
};

const CompleteRequest = ({ req, onBack, onDone }: { req: MaintenanceRequest; onBack: () => void; onDone: () => void }) => {
  const complete = useCompleteMaintenance();
  const submit = async () => {
    try {
      await complete.mutateAsync({ id: req.id });
      toast.success("Đã xác nhận sửa chữa hoàn tất", {
        description: "Yêu cầu chuyển sang Đã được sửa.",
      });
      onDone();
    } catch (err) {
      toastError(err, "Không xác nhận hoàn tất được");
    }
  };
  return (
    <MaintenanceDialogFrame
      title="Xác nhận đã được sửa?"
      onClose={onDone}
      footer={
        <>
          <button type="button" onClick={onBack} className={mBtn.ghost}>
            Quay lại
          </button>
          <button type="button" onClick={submit} disabled={complete.isPending} className={mBtn.success}>
            {complete.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Xác nhận xong
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <ListingBrief listingId={req.listingId} title={req.listingTitle} />
        <p className="text-[13px] text-zinc-600 dark:text-zinc-300">
          Sự cố <b>{MAINTENANCE_CATEGORY_LABEL[req.category]}</b> “{req.description}” đã được khắc phục xong. Sau khi xác nhận, yêu cầu sẽ đóng
          {req.latestReport?.status === "OPEN" ? " và báo cáo đang mở với Admin được tự hủy." : "."}
        </p>
      </div>
    </MaintenanceDialogFrame>
  );
};

const ReportRequest = ({ req, onBack, onDone }: { req: MaintenanceRequest; onBack: () => void; onDone: () => void }) => {
  const report = useReportMaintenance();
  const [reason, setReason] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const valid = reason.trim().length >= 5 && files.length > 0;
  const submit = async () => {
    try {
      await report.mutateAsync({ id: req.id, reason: reason.trim(), files });
      toast.success("Đã gửi báo cáo tới quản trị viên", {
        description: "Admin sẽ xem ảnh bằng chứng và xử lý chủ trọ nếu đúng.",
      });
      onDone();
    } catch (err) {
      toastError(err, "Không gửi được báo cáo");
    }
  };
  return (
    <MaintenanceDialogFrame
      title="Báo cáo chủ trọ với Admin"
      subtitle="Dùng khi chủ trọ không xác nhận hoặc không cho thợ đến sửa"
      onClose={onDone}
      footer={
        <>
          <button type="button" onClick={onBack} className={mBtn.ghost}>
            Quay lại
          </button>
          <button type="button" onClick={submit} disabled={!valid || report.isPending} className={mBtn.danger}>
            {report.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />} Gửi báo cáo
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <ListingBrief listingId={req.listingId} title={req.listingTitle} />
        <p className="rounded-xl bg-zinc-50 px-3.5 py-2.5 text-[12.5px] text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-300">
          <b>{MAINTENANCE_CATEGORY_LABEL[req.category]}:</b> {req.description}
        </p>
        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Lý do báo cáo</p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_REPORT_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-left text-[11.5px] transition-colors cursor-pointer",
                  reason === r
                    ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800",
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Mô tả rõ việc chủ trọ không xác nhận hoặc không cho thợ tới sửa…"
            className={mInput}
          />
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">
            Ảnh bằng chứng <span className="font-normal text-zinc-400">(bắt buộc, 1–5 ảnh: chỗ hỏng, tin nhắn hẹn sửa…)</span>
          </p>
          <EvidencePicker files={files} onChange={setFiles} onError={(m) => toast.error(m)} />
        </div>
        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Nếu báo cáo đúng, Admin sẽ <b>cảnh cáo</b> chủ trọ: chủ trọ không đăng tin, không rút tiền được cho tới khi sửa xong.
        </p>
      </div>
    </MaintenanceDialogFrame>
  );
};

/** Một ô trong dải chọn nhà (ảnh nhỏ + tên + ngày nhận phòng) */
const RentalChip = ({ d, active, onClick }: { d: RentalDeposit; active: boolean; onClick: () => void }) => {
  const p = useBeProperty(d.listingId).data;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-[240px] shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition-colors cursor-pointer",
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
          : "border-zinc-200/70 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#151518] dark:hover:border-zinc-600",
      )}
    >
      <img src={p?.thumbnailUrl || p?.images?.[0] || FALLBACK_IMG} alt="" className="h-11 w-14 shrink-0 rounded-lg bg-zinc-100 object-cover dark:bg-zinc-800" />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-bold">{d.listingTitle}</span>
        <span className={cn("block truncate text-[11px]", active ? "opacity-70" : "text-zinc-400")}>
          {p?.district ?? "—"} · nhận {d.releasedAt ? dt(d.releasedAt).split(" ").pop() : "—"}
        </span>
      </span>
    </button>
  );
};

/** Khối lớn "Nhà đang thuê": ảnh bên trái, thông tin + thông tin chủ trọ + thao tác bên phải */
const CurrentHome = ({
  d,
  openMaintenance,
  onReport,
  onMoveOut,
}: {
  d: RentalDeposit;
  /** Số yêu cầu sửa chữa chưa xong của đơn này — còn thì BE chặn trả phòng */
  openMaintenance: number;
  onReport: () => void;
  onMoveOut: () => void;
}) => {
  const router = useRouter();
  const p = useBeProperty(d.listingId).data;
  const { data: landlord } = usePublicUser(d.ownerId);
  const openChat = useOpenConversation();
  const cancelMoveOut = useCancelMoveOut();
  const movingOut = !!d.moveOutRequestedAt;

  const cancel = () =>
    cancelMoveOut.mutate(d.id, {
      onSuccess: () => toast.success("Đã hủy yêu cầu trả phòng"),
      onError: (err) => toastError(err, "Không hủy được yêu cầu trả phòng"),
    });

  const facts = [p?.area ? { icon: Ruler, label: `${p.area} m²` } : null, p?.bedrooms ? { icon: BedDouble, label: `${p.bedrooms} phòng ngủ` } : null].filter(
    Boolean,
  ) as { icon: typeof Ruler; label: string }[];

  const chatLandlord = () => {
    openChat.mutate(
      { type: "TENANT_LANDLORD", participantId: d.ownerId },
      {
        onSuccess: (c) => router.push(`/messages?c=${c.id}&listing=${d.listingId}`),
        onError: (err) => toastError(err, "Không mở được hội thoại với chủ trọ"),
      },
    );
  };

  return (
    <section className={cn(card, "grid overflow-hidden md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
      <div className="relative min-h-[220px] bg-zinc-100 dark:bg-zinc-800">
        <img src={p?.thumbnailUrl || p?.images?.[0] || FALLBACK_IMG} alt={d.listingTitle} className="absolute inset-0 h-full w-full object-cover" />
        <span
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow",
            movingOut ? "bg-amber-500" : "bg-emerald-600",
          )}
        >
          {movingOut ? <LogOut className="h-3.5 w-3.5" /> : <Home className="h-3.5 w-3.5" />} {movingOut ? "Chờ xác nhận trả phòng" : "Đang thuê"}
        </span>
      </div>

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 className="text-[20px] font-extrabold leading-tight text-zinc-900 dark:text-white">{d.listingTitle}</h2>
          {p && (
            <p className="mt-1 flex items-center gap-1 text-[12.5px] text-zinc-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{[p.address, p.district, p.city].filter(Boolean).join(", ")}</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {facts.map((f) => (
              <span
                key={f.label}
                className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 text-[11.5px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                <f.icon className="h-3.5 w-3.5" /> {f.label}
              </span>
            ))}
            {landlord && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 py-1 text-[11.5px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                <UserRound className="h-3.5 w-3.5 text-zinc-500" />
                Chủ trọ: <b>{landlord.fullName}</b>
                {landlord.phone && (
                  <a href={`tel:${landlord.phone}`} className="ml-1 inline-flex items-center gap-0.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                    <Phone className="h-3 w-3" /> {landlord.phone}
                  </a>
                )}
              </span>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            {
              icon: Wallet,
              label: "Giá thuê",
              value: p?.priceExact ?? p?.priceDisplay ?? "—",
            },
            {
              icon: CalendarCheck,
              label: "Nhận phòng",
              value: d.releasedAt ? dt(d.releasedAt).split(" ").pop() : "—",
            },
            { icon: Wallet, label: "Tiền cọc đã đặt", value: vnd(d.amountVnd) },
          ].map((x) => (
            <div key={x.label} className="rounded-xl bg-zinc-50 px-3.5 py-3 dark:bg-zinc-800/50">
              <dt className="flex items-center gap-1 text-[11px] text-zinc-400">
                <x.icon className="h-3.5 w-3.5" /> {x.label}
              </dt>
              <dd className="mt-0.5 truncate text-[13.5px] font-bold tabular-nums text-zinc-900 dark:text-white">{x.value}</dd>
            </div>
          ))}
        </dl>

        {movingOut && (
          <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Bạn đã yêu cầu trả phòng lúc {dt(d.moveOutRequestedAt!)}. Đang chờ chủ trọ kiểm tra phòng và xác nhận.
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-2">
          {!movingOut && (
            <button
              type="button"
              onClick={onReport}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-900 px-4 text-[13px] font-semibold text-white dark:bg-white dark:text-zinc-900 cursor-pointer"
            >
              <Wrench className="h-4 w-4" /> Báo sự cố / sửa chữa
            </button>
          )}
          {d.allowedActions.includes("REQUEST_MOVE_OUT") && (
            <button
              type="button"
              onClick={onMoveOut}
              disabled={openMaintenance > 0}
              title={openMaintenance > 0 ? `Còn ${openMaintenance} yêu cầu sửa chữa chưa xong — phòng phải hết việc sửa chữa mới trả được` : undefined}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-200 px-4 text-[13px] font-semibold text-rose-600 hover:border-rose-500 dark:border-rose-900 dark:text-rose-400 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" /> Trả phòng
            </button>
          )}
          {d.allowedActions.includes("CANCEL_MOVE_OUT") && (
            <button
              type="button"
              onClick={cancel}
              disabled={cancelMoveOut.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-4 text-[13px] font-semibold text-zinc-800 hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white cursor-pointer disabled:opacity-60"
            >
              {cancelMoveOut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />} Hủy yêu cầu trả phòng
            </button>
          )}
          <button
            type="button"
            onClick={chatLandlord}
            disabled={openChat.isPending}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-4 text-[13px] font-semibold text-zinc-800 hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white cursor-pointer disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4" /> Nhắn chủ trọ
          </button>
          <Link
            href={`/properties/${d.listingId}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-4 text-[13px] font-semibold text-zinc-800 no-underline hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white"
          >
            Xem tin <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/payment"
            className="inline-flex h-10 items-center px-2 text-[12.5px] font-semibold text-zinc-500 no-underline hover:text-zinc-900 dark:hover:text-white"
          >
            Đơn cọc #{shortId(d.id)}
          </Link>
        </div>
      </div>
    </section>
  );
};
