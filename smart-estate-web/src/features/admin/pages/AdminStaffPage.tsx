"use client";

import { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  X,
  Lock,
  LockOpen,
  Loader2,
  AlertCircle,
  RefreshCw,
  Info,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { RefreshButton } from "@/components/common/RefreshButton";
import { useAuth } from "@/features/auth/context/AuthContext";
import { PASSWORD_MAX, PHONE_RE, type BackendUser } from "@/features/auth/api/auth.api";
import type { AccountStatus } from "@/features/auth/types/auth.types";
import {
  ADMIN_PASSWORD_MIN,
  useAllUsers,
  useCreateAdmin,
  useDeleteAdmin,
  useUpdateAdmin,
  useUserLock,
} from "@/features/admin/api/admin.api";
import {
  Avatar,
  Empty,
  PageHeader,
  btnDanger,
  btnGhost,
  btnPrimary,
  fmtDate,
  inputCls,
  labelCls,
  panel,
} from "@/features/admin/components/AdminUi";
import { getErrorMessage } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { Tone } from "@/features/rental/lib/labels";
import { StatusPill as TonePill } from "@/features/rental/components/RentalUi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_META: Record<AccountStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Đang hoạt động", tone: "success" },
  PENDING_VERIFICATION: { label: "Chờ xác minh", tone: "warning" },
  LOCKED: { label: "Đã khóa", tone: "danger" },
  DELETED: { label: "Đã xóa", tone: "neutral" },
};

const QUICK_LOCK_REASONS = [
  "Nghỉ việc / chuyển công tác",
  "Tạm ngừng quyền quản trị",
  "Nghi ngờ lộ thông tin đăng nhập",
];

type FormMode = { kind: "add" } | { kind: "edit"; staff: BackendUser };

const StaffForm = ({
  mode,
  currentUserId,
  existingEmails,
  onClose,
}: {
  mode: FormMode;
  currentUserId?: string;
  existingEmails: string[];
  onClose: () => void;
}) => {
  const editing = mode.kind === "edit" ? mode.staff : null;
  const isEditingSelf = !!editing && editing.id === currentUserId;

  const createAdmin = useCreateAdmin();
  const updateAdmin = useUpdateAdmin();

  const [fullName, setFullName] = useState(editing?.fullName ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [phone, setPhone] = useState(editing?.phone ?? "");
  const [password, setPassword] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(Boolean(editing?.isSuperAdmin));
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPending = createAdmin.isPending || updateAdmin.isPending;
  const superToggleDisabled = isPending || isEditingSelf;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const cleanedPhone = phone.replace(/\s/g, "");

    if (trimmedName.length < 1 || trimmedName.length > 200) {
      return setError("Nhập họ và tên nhân viên (tối đa 200 ký tự).");
    }
    if (!editing) {
      if (!EMAIL_RE.test(normalizedEmail)) return setError("Email không hợp lệ.");
      if (existingEmails.includes(normalizedEmail)) return setError("Email này đã có tài khoản.");
    }
    if (cleanedPhone && !PHONE_RE.test(cleanedPhone)) {
      return setError("Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.");
    }
    if (!editing && (password.length < ADMIN_PASSWORD_MIN || password.length > PASSWORD_MAX)) {
      return setError(`Mật khẩu khởi tạo cần từ ${ADMIN_PASSWORD_MIN} đến ${PASSWORD_MAX} ký tự.`);
    }

    try {
      if (editing) {
        const nextPhone = cleanedPhone || null;
        const nameChanged = trimmedName !== editing.fullName;
        const phoneChanged = nextPhone !== (editing.phone ?? null);
        const superChanged = !superToggleDisabled && isSuperAdmin !== Boolean(editing.isSuperAdmin);
        if (!nameChanged && !phoneChanged && !superChanged) {
          onClose();
          return;
        }
        const updated = await updateAdmin.mutateAsync({
          id: editing.id,
          ...(nameChanged ? { fullName: trimmedName } : {}),
          ...(phoneChanged ? { phone: nextPhone } : {}),
          ...(superChanged ? { isSuperAdmin } : {}),
        });
        toast.success("Đã cập nhật nhân viên", { description: updated.fullName });
      } else {
        const created = await createAdmin.mutateAsync({
          email: normalizedEmail,
          fullName: trimmedName,
          password,
          ...(cleanedPhone ? { phone: cleanedPhone } : {}),
          isSuperAdmin,
        });
        toast.success("Đã tạo tài khoản quản trị viên", {
          description: `${created.fullName} (${created.isSuperAdmin ? "Super Admin" : "Quản trị viên"}) có thể đăng nhập ngay.`,
        });
      }
      onClose();
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toastError(err, editing ? "Không cập nhật được nhân viên" : "Không tạo được tài khoản");
    }
  };

  return (
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
        <div>
          <h2 className="text-[17px] font-semibold">
            {editing ? "Sửa thông tin nhân viên" : "Thêm nhân viên quản trị"}
          </h2>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            Tài khoản vai trò ADMIN kích hoạt ngay, toàn quyền các mục nghiệp vụ.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary cursor-pointer disabled:opacity-40"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 px-6 py-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>Họ và tên *</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Nguyễn Thị Thu"
              maxLength={200}
              className={inputCls}
              disabled={isPending}
            />
          </div>
          <div>
            <label className={labelCls}>Email đăng nhập *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@smartestate.vn"
              className={cn(inputCls, editing && "opacity-60 cursor-not-allowed")}
              disabled={!!editing || isPending}
            />
          </div>
          <div>
            <label className={labelCls}>Số điện thoại</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0912345678 (để trống nếu không có)"
              className={inputCls}
              disabled={isPending}
            />
          </div>
        </div>

        {/* Phân quyền Super Admin */}
        <label
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3",
            superToggleDisabled ? "opacity-65 cursor-not-allowed" : "cursor-pointer hover:border-foreground/40",
          )}
        >
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold">
              <ShieldCheck className="h-4 w-4 text-[#C9A253]" /> Cấp quyền Super Admin
            </span>
            <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
              {isEditingSelf
                ? "Không thể tự thu hồi quyền Super Admin của chính mình."
                : "Cho phép toàn quyền quản lý nhân viên (thêm, sửa, phân quyền, khóa và xóa tài khoản quản trị viên khác)."}
            </span>
          </span>
          <input
            type="checkbox"
            checked={isSuperAdmin}
            disabled={superToggleDisabled}
            onChange={(e) => setIsSuperAdmin(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-[#121212] dark:accent-white"
          />
        </label>

        {!editing ? (
          <div>
            <label className={cn(labelCls, "flex justify-between")}>
              <span>Mật khẩu khởi tạo *</span>
              <span className="tabular-nums text-[11px] font-normal">
                {password.length}/{ADMIN_PASSWORD_MIN}+ ký tự
              </span>
            </label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`Tối thiểu ${ADMIN_PASSWORD_MIN} ký tự`}
                maxLength={PASSWORD_MAX}
                className={cn(inputCls, "pr-11")}
                disabled={isPending}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary cursor-pointer"
                aria-label="Hiện mật khẩu"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">
              Gửi mật khẩu ban đầu này cho nhân viên; nhân viên có thể tự đổi lại qua chức năng Quên mật khẩu.
            </p>
          </div>
        ) : (
          <p className="rounded-2xl bg-background px-4 py-3 text-[12px] text-muted-foreground">
            Email không thể thay đổi. Để đặt lại mật khẩu, nhân viên dùng chức năng <b>Quên mật khẩu</b> ở màn hình đăng nhập.
          </p>
        )}

        {error && (
          <p className="rounded-xl bg-[#F1DDD5] px-3.5 py-2.5 text-[12.5px] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]">
            {error}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} disabled={isPending} className={btnGhost}>
          Hủy
        </button>
        <button type="submit" disabled={isPending} className={btnPrimary}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {editing ? "Lưu thay đổi" : "Tạo tài khoản"}
        </button>
      </div>
    </form>
  );
};

/** Hộp thoại khóa (bắt buộc lý do) hoặc mở khóa tài khoản ADMIN */
const LockAdminDialog = ({ staff, onClose }: { staff: BackendUser; onClose: () => void }) => {
  const mutate = useUserLock();
  const locking = staff.status !== "LOCKED";
  const [reason, setReason] = useState("");

  const submit = () => {
    const r = reason.trim();
    if (locking && !r) {
      return void toast.error("Thiếu lý do khóa", { description: "Nhập lý do khóa tài khoản nhân viên." });
    }
    mutate.mutate(
      { id: staff.id, action: locking ? "lock" : "unlock", reason: locking ? r : undefined },
      {
        onSuccess: (u) => {
          toast.success(locking ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản", { description: u.fullName });
          onClose();
        },
        onError: (e) => toastError(e, locking ? "Không khóa được tài khoản" : "Không mở khóa được tài khoản"),
      },
    );
  };

  return (
    <div>
      <div className="border-b border-border px-6 py-5">
        <h2 className="text-[17px] font-semibold">
          {locking ? "Khóa tài khoản nhân viên" : "Mở khóa tài khoản nhân viên"}
        </h2>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          <b>{staff.fullName}</b> · {staff.email}
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        {locking ? (
          <>
            <p className="rounded-xl bg-secondary px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
              Nhân viên sẽ bị thu hồi mọi phiên đăng nhập và không thể truy cập trang quản trị cho tới khi được mở khóa.
            </p>
            <div>
              <p className={labelCls}>Lý do thường gặp</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_LOCK_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-[12px] hover:border-foreground/40 cursor-pointer"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={cn(labelCls, "flex justify-between")}>
                Lý do khóa * <span className="tabular-nums">{reason.length}/500</span>
              </label>
              <textarea
                autoFocus
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="VD: Nhân viên tạm nghỉ, thu hồi quyền quản trị tạm thời."
                className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-[13.5px] outline-none focus:border-foreground"
              />
            </div>
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Tài khoản quản trị viên sẽ được khôi phục quyền truy cập ngay sau khi mở khóa.
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} disabled={mutate.isPending} className={btnGhost}>
          Hủy
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={mutate.isPending}
          className={locking ? btnDanger : cn(btnGhost, "bg-secondary")}
        >
          {mutate.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : locking ? (
            <Lock className="h-4 w-4" />
          ) : (
            <LockOpen className="h-4 w-4" />
          )}
          {locking ? "Khóa tài khoản" : "Mở khóa"}
        </button>
      </div>
    </div>
  );
};

/** Quản lý nhân viên: 2 cấp Quản trị viên & Super Admin (Super Admin có toàn quyền như nhau). */
export const AdminStaffPage = () => {
  const { user } = useAuth();
  const admins = useAllUsers("ADMIN");
  const deleteAdmin = useDeleteAdmin();

  const [mode, setMode] = useState<FormMode | null>(null);
  const [locking, setLocking] = useState<BackendUser | null>(null);
  const [removing, setRemoving] = useState<BackendUser | null>(null);
  const [q, setQ] = useState("");

  const staff = admins.data ?? [];
  const meFromList = staff.find((x) => x.id === user?.id);
  const canManageStaff = Boolean(meFromList ? meFromList.isSuperAdmin : user?.isSuperAdmin);

  const superCount = staff.filter((x) => x.isSuperAdmin).length;
  const activeCount = staff.filter((x) => x.status === "ACTIVE").length;
  const activeSuperCount = staff.filter((x) => x.status === "ACTIVE" && x.isSuperAdmin).length;
  const lockedCount = staff.filter((x) => x.status === "LOCKED").length;

  const s = q.trim().toLowerCase();
  const list = staff.filter(
    (x) =>
      !s ||
      x.fullName.toLowerCase().includes(s) ||
      x.email.toLowerCase().includes(s) ||
      (x.phone ?? "").includes(s),
  );
  const allEmails = staff.map((x) => x.email.toLowerCase());

  const handleConfirmDelete = async () => {
    if (!removing) return;
    try {
      await deleteAdmin.mutateAsync(removing.id);
      toast.success("Đã xóa tài khoản nhân viên", { description: `${removing.fullName} (${removing.email})` });
      setRemoving(null);
    } catch (err) {
      toastError(err, "Không xóa được tài khoản");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý nhân viên"
        desc="Quản trị viên có toàn quyền các mục nghiệp vụ; Super Admin được thêm, sửa, phân quyền, khóa và xóa nhân viên"
        actions={
          <>
            <RefreshButton keys={[["admin", "users"]]} />
            {canManageStaff && (
              <button type="button" onClick={() => setMode({ kind: "add" })} className={btnPrimary}>
                <Plus className="h-4 w-4" /> Thêm nhân viên
              </button>
            )}
          </>
        }
      />

      {!admins.isLoading && !canManageStaff && (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 text-[13px] text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A253]" />
          <p>
            Bạn đang đăng nhập với quyền <b className="text-foreground">Quản trị viên</b> (chế độ chỉ xem ở trang này).
            Bạn vẫn có toàn quyền ở các mục nghiệp vụ khác; để thêm, sửa, khóa hoặc xóa nhân viên quản trị, cần được cấp
            quyền <b className="text-foreground">Super Admin</b>.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={cn(panel, "px-5 py-4")}>
          <p className="text-[12px] text-muted-foreground">Tổng quản trị viên</p>
          <p className="mt-2 text-[28px] leading-none tabular-nums">{staff.length}</p>
          <p className="mt-2 text-[11.5px] text-muted-foreground">Tài khoản truy cập quản trị</p>
        </div>
        <div className={cn(panel, "px-5 py-4")}>
          <p className="text-[12px] text-muted-foreground">Super Admin</p>
          <p className="mt-2 text-[28px] leading-none tabular-nums">{superCount}</p>
          <p className="mt-2 text-[11.5px] text-muted-foreground">Được quản lý nhân viên</p>
        </div>
        <div className={cn(panel, "px-5 py-4")}>
          <p className="text-[12px] text-muted-foreground">Đang hoạt động</p>
          <p className="mt-2 text-[28px] leading-none tabular-nums">{activeCount}</p>
          <p className="mt-2 text-[11.5px] text-muted-foreground">Có thể đăng nhập ngay</p>
        </div>
        <div className={cn(panel, "px-5 py-4")}>
          <p className="text-[12px] text-muted-foreground">Đang tạm khóa</p>
          <p className="mt-2 text-[28px] leading-none tabular-nums">{lockedCount}</p>
          <p className="mt-2 text-[11.5px] text-muted-foreground">Đã thu hồi phiên đăng nhập</p>
        </div>
      </div>

      <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-4 sm:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo tên, email, số điện thoại"
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
        />
      </label>

      {admins.isLoading ? (
        <div className={cn(panel, "h-48 animate-pulse")} />
      ) : admins.isError ? (
        <div className={cn(panel, "flex flex-col items-center gap-3 p-10 text-center")}>
          <AlertCircle className="h-6 w-6 text-[#86402F] dark:text-[#E3AE9F]" />
          <p className="text-[13.5px] font-medium">{getErrorMessage(admins.error)}</p>
          <button type="button" onClick={() => admins.refetch()} className={btnGhost}>
            <RefreshCw className="h-4 w-4" /> Thử lại
          </button>
        </div>
      ) : list.length === 0 ? (
        <Empty>{s ? "Không tìm thấy nhân viên phù hợp." : "Chưa có nhân viên nào."}</Empty>
      ) : (
        <div className={cn(panel, "overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3.5 font-medium">Nhân viên</th>
                  <th className="px-5 py-3.5 font-medium">Quyền hạn</th>
                  <th className="px-5 py-3.5 font-medium">Điện thoại</th>
                  <th className="px-5 py-3.5 font-medium">Trạng thái</th>
                  <th className="px-5 py-3.5 font-medium">Ngày tạo</th>
                  {canManageStaff && <th className="px-5 py-3.5" />}
                </tr>
              </thead>
              <tbody>
                {list.map((x) => {
                  const isMe = x.id === user?.id;
                  const isSuper = Boolean(x.isSuperAdmin);
                  const isLocked = x.status === "LOCKED";
                  const isLastActive =
                    (x.status === "ACTIVE" && activeCount <= 1) ||
                    (x.status === "ACTIVE" && isSuper && activeSuperCount <= 1);
                  const st = STATUS_META[x.status] ?? { label: x.status, tone: "neutral" as Tone };
                  return (
                    <tr key={x.id} className="border-t border-border/70 hover:bg-background/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={x.fullName} className="bg-primary text-primary-foreground" />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-medium">
                              {x.fullName}
                              {isMe && (
                                <span className="rounded-full bg-secondary px-2 text-[10.5px] font-semibold">Bạn</span>
                              )}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">{x.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <ShieldCheck className="h-4 w-4 text-[#C9A253]" /> Super Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <Shield className="h-4 w-4" /> Quản trị viên
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 tabular-nums text-muted-foreground">{x.phone ?? "—"}</td>
                      <td className="px-5 py-3">
                        <TonePill label={st.label} tone={st.tone} />
                      </td>
                      <td className="px-5 py-3 tabular-nums">{fmtDate(x.createdAt)}</td>
                      {canManageStaff && (
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              title="Sửa thông tin & quyền"
                              onClick={() => setMode({ kind: "edit", staff: x })}
                              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title={
                                isMe
                                  ? "Không thể khóa tài khoản đang đăng nhập"
                                  : isLocked
                                    ? "Mở khóa tài khoản"
                                    : "Khóa tài khoản"
                              }
                              disabled={isMe}
                              onClick={() => setLocking(x)}
                              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {isLocked ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                            </button>
                            <button
                              type="button"
                              title={
                                isMe
                                  ? "Không thể xóa tài khoản đang đăng nhập"
                                  : isLastActive
                                    ? "Cần giữ lại ít nhất 1 Super Admin đang hoạt động"
                                    : "Xóa tài khoản"
                              }
                              disabled={isMe || isLastActive}
                              onClick={() => setRemoving(x)}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-[#86402F] hover:bg-[#F1DDD5] disabled:opacity-30 dark:text-[#E3AE9F] dark:hover:bg-[#38221C] cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!mode} onOpenChange={(o) => !o && setMode(null)} className="max-w-xl">
        {mode && (
          <StaffForm
            key={mode.kind === "edit" ? mode.staff.id : "add"}
            mode={mode}
            currentUserId={user?.id}
            existingEmails={allEmails}
            onClose={() => setMode(null)}
          />
        )}
      </Dialog>

      <Dialog open={!!locking} onOpenChange={(o) => !o && setLocking(null)} className="max-w-md">
        {locking && <LockAdminDialog key={locking.id} staff={locking} onClose={() => setLocking(null)} />}
      </Dialog>

      <Dialog
        open={!!removing}
        onOpenChange={(o) => !o && !deleteAdmin.isPending && setRemoving(null)}
        className="max-w-md"
      >
        {removing && (
          <div className="p-6">
            <h2 className="text-[17px] font-semibold">Xóa tài khoản nhân viên?</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Tài khoản <b className="text-foreground">{removing.fullName}</b> ({removing.email}) sẽ bị vô hiệu hóa vĩnh viễn và thu hồi mọi phiên đăng nhập.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoving(null)}
                disabled={deleteAdmin.isPending}
                className={btnGhost}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteAdmin.isPending}
                className={btnDanger}
              >
                {deleteAdmin.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Xóa tài khoản
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
