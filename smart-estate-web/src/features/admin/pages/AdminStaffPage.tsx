"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Search, ShieldCheck, Eye, EyeOff, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useAllUsers } from "@/features/admin/api/admin.api";
import {
  POSITION_DESC,
  POSITION_LABEL,
  addStaff,
  deleteStaff,
  editStaff,
  mergeStaff,
  useStaffState,
  type Staff,
  type StaffPosition,
} from "@/features/admin/lib/staffMock";
import { Avatar, Empty, Notice, PageHeader, SampleBadge, btnDanger, btnGhost, btnPrimary, fmtDate, inputCls, labelCls, panel } from "@/features/admin/components/AdminUi";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{9}$/;
/** Cùng quy tắc mật khẩu của BE (identity): ≥ 8 ký tự, có chữ hoa, chữ thường, số */
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

type FormMode = { kind: "add" } | { kind: "edit"; staff: Staff };

const StaffForm = ({ mode, existingEmails, onClose }: { mode: FormMode; existingEmails: string[]; onClose: () => void }) => {
  const editing = mode.kind === "edit" ? mode.staff : null;
  const [fullName, setFullName] = useState(editing?.fullName ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [phone, setPhone] = useState(editing?.phone ?? "");
  const [position, setPosition] = useState<StaffPosition>(editing?.position ?? "MODERATOR");
  const [active, setActive] = useState(editing?.active ?? true);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (fullName.trim().length < 2) return setError("Nhập họ tên nhân viên.");
    if (!EMAIL_RE.test(em)) return setError("Email không hợp lệ.");
    if (existingEmails.includes(em) && em !== editing?.email.toLowerCase()) return setError("Email này đã có tài khoản.");
    if (phone && !PHONE_RE.test(phone.replace(/\s/g, ""))) return setError("Số điện thoại gồm 10 số, bắt đầu bằng 0.");
    if (!editing && !PASSWORD_RE.test(password)) return setError("Mật khẩu ít nhất 8 ký tự, có chữ hoa, chữ thường và số.");
    if (editing && password && !PASSWORD_RE.test(password)) return setError("Mật khẩu mới ít nhất 8 ký tự, có chữ hoa, chữ thường và số.");

    const data = { fullName: fullName.trim(), email: em, phone: phone.replace(/\s/g, "") || undefined, position };
    if (editing) editStaff(editing.id, { ...data, active });
    else addStaff(data);
    onClose();
  };

  return (
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
        <div>
          <h2 className="text-[17px] font-semibold">{editing ? "Sửa thông tin nhân viên" : "Thêm nhân viên"}</h2>
          <p className="mt-1 text-[12.5px] text-muted-foreground">Tài khoản vai trò ADMIN, được truy cập trang quản trị.</p>
        </div>
        <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary cursor-pointer" aria-label="Đóng">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 px-6 py-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>Họ và tên *</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="VD: Nguyễn Thị Thu" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email đăng nhập *</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@smartestate.vn" className={inputCls} disabled={editing?.source === "api"} />
          </div>
          <div>
            <label className={labelCls}>Số điện thoại</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xx xxx xxx" className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>Chức vụ</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(POSITION_LABEL) as StaffPosition[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPosition(p)}
                className={cn(
                  "rounded-2xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                  position === p ? "border-foreground bg-background" : "border-border hover:border-foreground/40",
                )}
              >
                <p className="text-[13px] font-semibold">{POSITION_LABEL[p]}</p>
                <p className="text-[11.5px] text-muted-foreground">{POSITION_DESC[p]}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>{editing ? "Đặt lại mật khẩu (để trống nếu không đổi)" : "Mật khẩu *"}</label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ít nhất 8 ký tự, có chữ hoa, chữ thường, số" className={cn(inputCls, "pr-11")} />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary cursor-pointer" aria-label="Hiện mật khẩu">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {editing && (
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-background px-4 py-3 cursor-pointer">
            <span>
              <span className="block text-[13px] font-semibold">Cho phép truy cập trang quản trị</span>
              <span className="block text-[11.5px] text-muted-foreground">Tắt để tạm khóa tài khoản nhân viên</span>
            </span>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-5 w-5 accent-[#121212] dark:accent-white" />
          </label>
        )}

        {error && <p className="rounded-xl bg-[#F1DDD5] px-3.5 py-2.5 text-[12.5px] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]">{error}</p>}
      </div>

      <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose} className={btnGhost}>
          Hủy
        </button>
        <button type="submit" className={btnPrimary}>
          {editing ? "Lưu thay đổi" : "Tạo tài khoản"}
        </button>
      </div>
    </form>
  );
};

/** Quản lý nhân viên: tài khoản role ADMIN. Danh sách đọc thật từ BE; thêm/sửa/xóa lưu tạm (mock). */
export const AdminStaffPage = () => {
  const { user } = useAuth();
  const admins = useAllUsers("ADMIN");
  const state = useStaffState();
  const [mode, setMode] = useState<FormMode | null>(null);
  const [removing, setRemoving] = useState<Staff | null>(null);
  const [q, setQ] = useState("");

  const staff = mergeStaff(admins.data ?? [], state);
  const s = q.trim().toLowerCase();
  const list = staff.filter((x) => !s || x.fullName.toLowerCase().includes(s) || x.email.toLowerCase().includes(s));
  const allEmails = [...staff.map((x) => x.email.toLowerCase())];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý nhân viên"
        desc="Tài khoản có quyền truy cập trang quản trị"
        actions={
          <>
            <SampleBadge title="Danh sách ADMIN đọc thật từ BE; thêm / sửa / xóa đang lưu tạm" />
            <button type="button" onClick={() => setMode({ kind: "add" })} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Thêm nhân viên
            </button>
          </>
        }
      />

      <Notice>
        Danh sách lấy từ <b>GET /admin/users?role=ADMIN</b>. BE <b>chưa có API tạo, sửa, xóa tài khoản ADMIN</b> (tài khoản admin hiện tạo bằng script seed), nên
        thao tác thêm / sửa / xóa đang <b>lưu tạm trên trình duyệt</b>. Nhân viên thêm mới chưa đăng nhập được cho tới khi BE có API.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(POSITION_LABEL) as StaffPosition[]).map((p) => (
          <div key={p} className={cn(panel, "px-5 py-4")}>
            <p className="text-[12px] text-muted-foreground">{POSITION_LABEL[p]}</p>
            <p className="mt-2 text-[28px] leading-none tabular-nums">{staff.filter((x) => x.position === p).length}</p>
            <p className="mt-2 text-[11.5px] text-muted-foreground">{POSITION_DESC[p]}</p>
          </div>
        ))}
      </div>

      <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-4 sm:w-80">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm nhân viên theo tên, email" className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" />
      </label>

      {admins.isLoading ? (
        <div className={cn(panel, "h-48 animate-pulse")} />
      ) : list.length === 0 ? (
        <Empty>Chưa có nhân viên nào.</Empty>
      ) : (
        <div className={cn(panel, "overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3.5 font-medium">Nhân viên</th>
                  <th className="px-5 py-3.5 font-medium">Chức vụ</th>
                  <th className="px-5 py-3.5 font-medium">Điện thoại</th>
                  <th className="px-5 py-3.5 font-medium">Trạng thái</th>
                  <th className="px-5 py-3.5 font-medium">Ngày tạo</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {list.map((x) => {
                  const isMe = x.id === user?.id;
                  return (
                    <tr key={x.id} className="border-t border-border/70 hover:bg-background/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={x.fullName} className={x.source === "api" ? "bg-primary text-primary-foreground" : ""} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-medium">
                              {x.fullName}
                              {isMe && <span className="rounded-full bg-secondary px-2 text-[10.5px] font-semibold">Bạn</span>}
                            </p>
                            <p className="truncate text-[12px] text-muted-foreground">{x.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-[#C9A253]" /> {POSITION_LABEL[x.position]}
                        </span>
                      </td>
                      <td className="px-5 py-3 tabular-nums text-muted-foreground">{x.phone ?? "—"}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            x.active ? "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]" : "bg-[#ECEAE6] text-[#8A8780] dark:bg-[#2A2927]",
                          )}
                        >
                          {x.active ? "Đang hoạt động" : "Tạm khóa"}
                        </span>
                        {x.source === "local" && <span className="ml-1.5 text-[10.5px] text-[#C9A253]" title="Lưu tạm trên trình duyệt">✦ tạm</span>}
                      </td>
                      <td className="px-5 py-3 tabular-nums">{fmtDate(x.createdAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" title="Sửa" onClick={() => setMode({ kind: "edit", staff: x })} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary cursor-pointer">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title={isMe ? "Không thể xóa tài khoản đang đăng nhập" : "Xóa"}
                            disabled={isMe}
                            onClick={() => setRemoving(x)}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[#86402F] hover:bg-[#F1DDD5] disabled:opacity-30 dark:text-[#E3AE9F] dark:hover:bg-[#38221C] cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!mode} onOpenChange={(o) => !o && setMode(null)} className="max-w-xl">
        {mode && <StaffForm key={mode.kind === "edit" ? mode.staff.id : "add"} mode={mode} existingEmails={allEmails} onClose={() => setMode(null)} />}
      </Dialog>

      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} className="max-w-md">
        {removing && (
          <div className="p-6">
            <h2 className="text-[17px] font-semibold">Xóa nhân viên?</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Tài khoản <b className="text-foreground">{removing.fullName}</b> ({removing.email}) sẽ mất quyền truy cập trang quản trị.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setRemoving(null)} className={btnGhost}>
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteStaff(removing.id);
                  setRemoving(null);
                }}
                className={btnDanger}
              >
                <Trash2 className="h-4 w-4" /> Xóa
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
