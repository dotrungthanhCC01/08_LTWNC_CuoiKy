"use client";

import { useMemo, useState } from "react";
import { Gavel, Loader2, Search, ShieldAlert } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAllUsers } from "@/features/admin/api/admin.api";
import { Empty, PageHeader, Tabs, panel } from "@/features/admin/components/AdminUi";
import {
  MAINTENANCE_CATEGORY_LABEL,
  REPORT_STATUS_META,
  useAdminMaintenanceReports,
  useResolveMaintenanceReport,
  type MaintenanceReportAdmin,
  type MaintenanceReportStatus,
  type ResolveMaintenanceDecision,
} from "@/features/maintenance/api/maintenance.api";
import { MaintenanceDetailBody, MaintenanceDialogFrame, RequestRow, mBtn, mInput } from "@/features/maintenance/components/MaintenanceUi";
import { Pagination } from "@/features/rental/components/PaymentTable";
import { useTablePaging } from "@/hooks/useTablePaging";
import { dt, shortId } from "@/features/rental/lib/labels";
import type { BackendUser } from "@/features/auth/api/auth.api";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { RefreshButton } from "@/components/common/RefreshButton";

type TabKey = MaintenanceReportStatus | "ALL";

type Decision = Extract<ResolveMaintenanceDecision, "DISMISS" | "WARNING">;

const DECISIONS: { value: Decision; title: string; desc: string; note: string }[] = [
  {
    value: "DISMISS",
    title: "Bác bỏ",
    desc: "Bằng chứng chưa đủ. Yêu cầu sửa chữa quay về trạng thái trước khi báo cáo.",
    note: "Bằng chứng chưa đủ để xác định chủ trọ vi phạm. Yêu cầu sửa chữa được tiếp tục theo dõi.",
  },
  {
    value: "WARNING",
    title: "Cảnh cáo",
    desc: "Chủ trọ phải sửa xong (người thuê xác nhận) mới được đăng tin mới và rút tiền.",
    note: "Cảnh cáo chủ trọ vì chưa xử lý yêu cầu sửa chữa. Chủ trọ bị khóa đăng tin và rút tiền cho tới khi sửa xong.",
  },
];

/** Khiếu nại bảo trì: người thuê báo cáo kèm ảnh → Admin xem bằng chứng, bác bỏ hoặc cảnh cáo chủ trọ */
export const AdminMaintenancePage = () => {
  const q = useAdminMaintenanceReports(undefined, true);
  const users = useAllUsers();
  const reports = useMemo(() => q.data ?? [], [q.data]);
  const byId = useMemo(() => new Map((users.data ?? []).map((u) => [u.id, u])), [users.data]);

  const [tab, setTab] = useState<TabKey>("OPEN");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const count = (s: MaintenanceReportStatus) => reports.filter((r) => r.status === s).length;
  const kw = search.trim().toLowerCase();
  const list = reports.filter((r) => {
    if (tab !== "ALL" && r.status !== tab) return false;
    if (!kw) return true;
    const t = byId.get(r.tenantId);
    const l = byId.get(r.landlordId);
    return [r.request.listingTitle, r.request.description, r.reason, MAINTENANCE_CATEGORY_LABEL[r.request.category], t?.fullName, t?.email, l?.fullName, l?.email]
      .join(" ")
      .toLowerCase()
      .includes(kw);
  });
  const p = useTablePaging(list, `${tab}|${kw}`, 7);
  const opened = reports.find((r) => r.id === openId);

  return (
    <div className="space-y-5">
      <PageHeader title="Khiếu nại bảo trì" desc="Người thuê báo cáo chủ trọ không xác nhận hoặc không sửa chữa — xem ảnh bằng chứng rồi bác bỏ hoặc cảnh cáo"
        actions={<RefreshButton keys={[["maintenance"], ["admin", "users"]]} />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<TabKey>
          value={tab}
          onChange={setTab}
          items={[
            { key: "OPEN", label: "Chờ xử lý", count: count("OPEN"), alert: true },
            { key: "RESOLVED", label: "Đã cảnh cáo", count: count("RESOLVED") },
            { key: "DISMISSED", label: "Đã bác bỏ", count: count("DISMISSED") },
            { key: "ALL", label: "Tất cả", count: reports.length },
          ]}
        />
        <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-4 sm:w-80">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo phòng, chủ trọ, người thuê…"
            className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      {q.isLoading ? (
        <div className={cn(panel, "flex items-center justify-center py-16 text-muted-foreground")}>
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <Empty>{tab === "OPEN" && !kw ? "Không có khiếu nại nào đang chờ xử lý." : "Không có khiếu nại nào khớp bộ lọc."}</Empty>
      ) : (
        <section className={cn(panel, "p-3")}>
          <div className="px-2 pb-2">
            <ul className="divide-y divide-border/60">
              {p.pageItems.map((r) => {
                const t = byId.get(r.tenantId);
                const l = byId.get(r.landlordId);
                return (
                  <li key={r.id} className="py-1">
                    <RequestRow
                      req={{ ...r.request, description: `Lý do báo cáo: ${r.reason}`, updatedAt: r.handledAt ?? r.createdAt }}
                      status={REPORT_STATUS_META[r.status]}
                      meta={
                        <>
                          {t?.fullName ?? "Người thuê"} báo cáo chủ trọ <b className="text-zinc-600 dark:text-zinc-300">{l?.fullName ?? "…"}</b>
                          {r.request.latestReport?.evidenceUrls?.length ? ` · ${r.request.latestReport.evidenceUrls.length} ảnh` : ""}
                        </>
                      }
                      onClick={() => setOpenId(r.id)}
                      className="hover:bg-secondary/60 dark:hover:bg-secondary/40"
                    />
                  </li>
                );
              })}
            </ul>
            <Pagination p={p} total={list.length} unit="khiếu nại" />
          </div>
        </section>
      )}

      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpenId(null)} className="max-w-2xl">
        {opened && (
          <ResolveDialog report={opened} tenant={byId.get(opened.tenantId)} landlord={byId.get(opened.landlordId)} onClose={() => setOpenId(null)} />
        )}
      </Dialog>
    </div>
  );
};

const ResolveDialog = ({
  report,
  tenant,
  landlord,
  onClose,
}: {
  report: MaintenanceReportAdmin;
  tenant?: BackendUser;
  landlord?: BackendUser;
  onClose: () => void;
}) => {
  const resolve = useResolveMaintenanceReport();
  const open = report.status === "OPEN";
  const [decision, setDecision] = useState<Decision>("WARNING");
  const [note, setNote] = useState(DECISIONS[1].note);

  const pick = (d: (typeof DECISIONS)[number]) => {
    setDecision(d.value);
    setNote(d.note);
  };

  const submit = async () => {
    try {
      await resolve.mutateAsync({ reportId: report.id, decision, adminNote: note.trim() });
      toast.success(decision === "WARNING" ? "Đã cảnh cáo chủ trọ" : "Đã bác bỏ báo cáo", {
        description: decision === "WARNING" ? "Chủ trọ bị khóa đăng tin và rút tiền cho tới khi sửa xong." : undefined,
      });
      onClose();
    } catch (err) {
      toastError(err, "Không xử lý được khiếu nại");
    }
  };

  return (
    <MaintenanceDialogFrame
      title={open ? "Xử lý khiếu nại" : "Chi tiết khiếu nại"}
      subtitle={`Mã #${shortId(report.id)} · báo cáo ${dt(report.createdAt)}`}
      status={REPORT_STATUS_META[report.status]}
      onClose={onClose}
      footer={
        open ? (
          <>
            <button type="button" onClick={onClose} className={mBtn.ghost}>
              Để sau
            </button>
            <button type="button" onClick={submit} disabled={resolve.isPending || note.trim().length < 5} className={decision === "WARNING" ? mBtn.danger : mBtn.primary}>
              {resolve.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : decision === "WARNING" ? <ShieldAlert className="h-4 w-4" /> : <Gavel className="h-4 w-4" />}
              {decision === "WARNING" ? "Cảnh cáo chủ trọ" : "Bác bỏ báo cáo"}
            </button>
          </>
        ) : undefined
      }
    >
      <MaintenanceDetailBody
        req={report.request}
        listingHref={`/properties/${report.request.listingId}`}
        people={[
          { label: "Người thuê (báo cáo)", name: tenant?.fullName, phone: tenant?.phone },
          { label: "Chủ trọ (bị báo cáo)", name: landlord?.fullName, phone: landlord?.phone },
        ]}
        reportLabel="Báo cáo của người thuê"
      />

      {open && (
        <div className="mt-5 space-y-3">
          <p className="text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Xem ảnh bằng chứng ở trên, rồi chọn</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {DECISIONS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => pick(d)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                  decision === d.value
                    ? d.value === "WARNING"
                      ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40"
                      : "border-zinc-900 bg-zinc-50 dark:border-white dark:bg-zinc-800/60"
                    : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-700",
                )}
              >
                <p className="text-[13px] font-bold text-zinc-900 dark:text-white">{d.title}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-500">{d.desc}</p>
              </button>
            ))}
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Kết luận gửi người thuê & chủ trọ</p>
            <textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={mInput} />
          </div>
        </div>
      )}
    </MaintenanceDialogFrame>
  );
};
