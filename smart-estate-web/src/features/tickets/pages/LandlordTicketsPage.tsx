"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Search, Wrench } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  LANDLORD_MAINTENANCE_STATUS,
  MAINTENANCE_CATEGORY_LABEL,
  useConfirmMaintenance,
  useMyMaintenance,
  type MaintenanceRequest,
  type MaintenanceStatus,
} from "@/features/maintenance/api/maintenance.api";
import { MaintenanceDetailBody, MaintenanceDialogFrame, RequestRow, mBtn, mInput } from "@/features/maintenance/components/MaintenanceUi";
import { usePublicUsers, type PublicUser } from "@/features/user/api/public-user.api";
import { Pagination } from "@/features/rental/components/PaymentTable";
import { useTablePaging } from "@/hooks/useTablePaging";
import { dt, shortId } from "@/features/rental/lib/labels";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { RefreshButton } from "@/components/common/RefreshButton";

type Filter = "ALL" | MaintenanceStatus;

/** Yêu cầu bị Admin cảnh cáo mà chưa xong: nổi bật để chủ trọ xử lý trước (đang bị khóa đăng tin, rút tiền) */
const landlordStatusOf = (r: MaintenanceRequest) =>
  r.warnedAt && r.status === "WAITING_REPAIR"
    ? { label: "Bị cảnh cáo · cần sửa", tone: "danger" as const }
    : LANDLORD_MAINTENANCE_STATUS[r.status];

/**
 * Bảo trì / sửa chữa của chủ trọ: danh sách gọn (mỗi yêu cầu một dòng), bấm để xem chi tiết.
 * Chủ trọ chỉ cần bấm "Xác nhận tiếp nhận" (ghi chú tùy chọn) → người thuê thấy "Đợi sửa chữa".
 */
export const LandlordTicketsPage = () => {
  const { user } = useAuth();
  const q = useMyMaintenance(undefined, !!user);
  const requests = useMemo(() => q.data ?? [], [q.data]);
  const { byId: tenants } = usePublicUsers(requests.map((r) => r.tenantId));

  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const count = (s: MaintenanceStatus) => requests.filter((r) => r.status === s).length;
  const kw = search.trim().toLowerCase();
  const list = requests.filter((r) => {
    if (filter !== "ALL" && r.status !== filter) return false;
    if (!kw) return true;
    const t = tenants.get(r.tenantId);
    return [r.listingTitle, r.description, MAINTENANCE_CATEGORY_LABEL[r.category], t?.fullName, t?.phone].join(" ").toLowerCase().includes(kw);
  });
  const p = useTablePaging(list, `${filter}|${kw}`, 7);
  const opened = requests.find((r) => r.id === openId);

  const tabs: { key: Filter; label: string; n: number; alert?: boolean }[] = [
    { key: "ALL", label: "Tất cả", n: requests.length },
    { key: "PENDING_LANDLORD", label: "Chờ xác nhận", n: count("PENDING_LANDLORD"), alert: true },
    { key: "WAITING_REPAIR", label: "Đợi sửa chữa", n: count("WAITING_REPAIR") },
    { key: "COMPLETED", label: "Đã được sửa", n: count("COMPLETED") },
    { key: "REPORTED", label: "Bị báo cáo", n: count("REPORTED"), alert: true },
    { key: "RESOLVED_BY_ADMIN", label: "Admin đã xử lý", n: count("RESOLVED_BY_ADMIN") },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-medium leading-none tracking-tight">Bảo trì / sửa chữa</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Xác nhận yêu cầu sửa chữa của người thuê. Chậm xác nhận hoặc không sửa có thể bị báo cáo lên quản trị viên.
          </p>
        </div>
        <RefreshButton keys={[["maintenance"]]} />
      </div>

      {/* Cần làm ngay */}
      {count("PENDING_LANDLORD") + count("REPORTED") > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-[#F0E5CE] px-5 py-3.5 text-[13px] text-[#765A22] dark:bg-[#352C1A] dark:text-[#DCC28E]">
          <Wrench className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            {count("PENDING_LANDLORD") > 0 && (
              <>
                <b>{count("PENDING_LANDLORD")}</b> yêu cầu đang chờ bạn xác nhận.{" "}
              </>
            )}
            {count("REPORTED") > 0 && (
              <>
                <b>{count("REPORTED")}</b> yêu cầu bị người thuê báo cáo Admin.
              </>
            )}
          </span>
          {count("PENDING_LANDLORD") > 0 && (
            <button type="button" onClick={() => setFilter("PENDING_LANDLORD")} className="font-semibold underline cursor-pointer">
              Xem ngay
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors cursor-pointer",
                filter === t.key ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
              )}
            >
              {t.label}
              {t.n > 0 && (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 text-[11px] tabular-nums",
                    t.alert && filter !== t.key ? "bg-[#C9A253] font-semibold text-[#121212]" : "opacity-65",
                  )}
                >
                  {t.n}
                </span>
              )}
            </button>
          ))}
        </div>
        <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-4 sm:w-72">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo phòng, người thuê, mô tả…"
            className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      <section className="rounded-[24px] bg-card p-3">
        {q.isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <CheckCircle2 className="h-7 w-7 text-muted-foreground" />
            <p className="mt-2 text-[14px] font-medium">Không có yêu cầu nào</p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {requests.length === 0 ? "Khi người thuê báo sự cố, yêu cầu sẽ hiện ở đây." : "Không có yêu cầu nào khớp bộ lọc."}
            </p>
          </div>
        ) : (
          <div className="px-2 pb-2">
            <ul className="divide-y divide-border/60">
              {p.pageItems.map((r) => {
                const t = tenants.get(r.tenantId);
                return (
                  <li key={r.id} className="py-1">
                    <RequestRow
                      req={r}
                      status={landlordStatusOf(r)}
                      meta={`Người thuê: ${t?.fullName ?? "…"}${t?.phone ? ` · ${t.phone}` : ""}`}
                      onClick={() => setOpenId(r.id)}
                      className="hover:bg-secondary/60 dark:hover:bg-secondary/40"
                    />
                  </li>
                );
              })}
            </ul>
            <Pagination p={p} total={list.length} unit="yêu cầu" />
          </div>
        )}
      </section>

      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpenId(null)} className="max-w-xl">
        {opened && <LandlordDetail req={opened} tenant={tenants.get(opened.tenantId)} onClose={() => setOpenId(null)} />}
      </Dialog>
    </div>
  );
};

const LandlordDetail = ({ req, tenant, onClose }: { req: MaintenanceRequest; tenant?: PublicUser; onClose: () => void }) => {
  const confirm = useConfirmMaintenance();
  const [note, setNote] = useState("");
  const pending = req.status === "PENDING_LANDLORD";

  const submit = async () => {
    try {
      await confirm.mutateAsync({ id: req.id, note: note.trim() || undefined });
      toast.success("Đã xác nhận yêu cầu sửa chữa", { description: "Người thuê thấy trạng thái Đợi sửa chữa." });
      onClose();
    } catch (err) {
      toastError(err, "Không xác nhận được yêu cầu");
    }
  };

  const hint =
    req.status === "WAITING_REPAIR"
      ? "Bạn đã xác nhận. Sắp xếp sửa chữa sớm; người thuê sẽ bấm xác nhận khi sự cố đã được khắc phục."
      : req.status === "REPORTED"
        ? "Người thuê đã báo cáo yêu cầu này lên Admin. Hãy liên hệ người thuê và khắc phục sớm."
        : null;

  return (
    <MaintenanceDialogFrame
      title="Yêu cầu sửa chữa"
      subtitle={`Mã #${shortId(req.id)} · gửi ${dt(req.createdAt)}`}
      status={landlordStatusOf(req)}
      onClose={onClose}
      footer={
        pending ? (
          <>
            <button type="button" onClick={onClose} className={mBtn.ghost}>
              Để sau
            </button>
            <button type="button" onClick={submit} disabled={confirm.isPending} className={mBtn.primary}>
              {confirm.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Xác nhận tiếp nhận
            </button>
          </>
        ) : undefined
      }
    >
      {hint && <p className="mb-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{hint}</p>}
      <MaintenanceDetailBody
        req={req}
        people={[{ label: "Người thuê", name: tenant?.fullName, phone: tenant?.phone }]}
        reportLabel="Người thuê báo cáo Admin"
      />
      {pending && (
        <div className="mt-4">
          <p className="mb-1.5 text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Ghi chú gửi người thuê (không bắt buộc)</p>
          <textarea
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Mai thợ điện sẽ gọi cho bạn trước khi qua."
            className={mInput}
          />
        </div>
      )}
    </MaintenanceDialogFrame>
  );
};
