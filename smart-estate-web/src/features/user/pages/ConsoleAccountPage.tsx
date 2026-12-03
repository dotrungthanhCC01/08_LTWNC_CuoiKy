"use client";

import { useConfirmDialog } from "@/components/common/useConfirmDialog";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, KeyRound, LogOut, Mail, MessageCircle, Pencil, Phone, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { EditProfileDialog } from "@/features/user/components/EditProfileDialog";
import { BankAccountSection } from "@/features/user/components/BankAccountSection";
import { cn } from "@/lib/utils";

const panel = "rounded-[24px] bg-card";
const ROLE_LABEL = { landlord: "Chủ trọ", admin: "Quản trị viên", user: "Người thuê" } as const;

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Trang tài khoản của chủ trọ (/landlord/account) và quản trị viên (/admin/account):
 * thông tin cá nhân (sửa được), tài khoản nhận tiền (chỉ chủ trọ), bảo mật, đăng xuất.
 */
export const ConsoleAccountPage = ({ role }: { role: "landlord" | "admin" }) => {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const [ask, confirmDialog] = useConfirmDialog();
  const [editOpen, setEditOpen] = useState(false);
  if (!user) return null;

  const base = role === "landlord" ? "/landlord" : "/admin";
  const rows = [
    { icon: UserRound, label: "Họ và tên", value: user.name },
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Điện thoại", value: user.phone || "Chưa cập nhật" },
    { icon: CalendarCheck, label: "Ngày tham gia", value: user.createdAt ? new Date(user.createdAt).toLocaleDateString("vi-VN") : "—" },
  ];
  const links =
    role === "landlord"
      ? [
          { icon: Wallet, label: "Đặt cọc & rút tiền", desc: "Theo dõi tiền cọc, tạo lệnh rút", href: "/landlord/deposits" },
          { icon: MessageCircle, label: "Tin nhắn hỗ trợ", desc: "Trao đổi với quản trị viên", href: "/landlord/chat" },
        ]
      : [
          { icon: Wallet, label: "Quản lý đặt cọc", desc: "Xác nhận tiền, chuyển tiền, hoàn cọc", href: "/admin/deposits" },
          { icon: MessageCircle, label: "Tin nhắn", desc: "Hỗ trợ chủ trọ và người thuê", href: "/admin/chat" },
        ];

  return (
    <div className="space-y-5">
      {confirmDialog}
      <div>
        <h1 className="text-[26px] font-medium leading-none tracking-tight">Tài khoản</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {role === "landlord" ? "Thông tin cá nhân và tài khoản ngân hàng nhận tiền cọc" : "Thông tin cá nhân và bảo mật tài khoản quản trị"}
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Hồ sơ */}
          <section className={cn(panel, "overflow-hidden")}>
            <div className="flex flex-wrap items-center gap-4 bg-primary px-6 py-6 text-primary-foreground">
              <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-primary-foreground/15 text-[20px] font-semibold">
                {user.avatar ? <img src={user.avatar} alt="" className="h-full w-full object-cover" /> : initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[20px] font-semibold">{user.name}</p>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-2.5 py-0.5 text-[11.5px] font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" /> {ROLE_LABEL[user.role]}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="flex h-10 items-center gap-2 rounded-full bg-primary-foreground px-4 text-[13px] font-semibold text-primary cursor-pointer"
              >
                <Pencil className="h-4 w-4" /> Chỉnh sửa
              </button>
            </div>
            <dl className="grid gap-px bg-border sm:grid-cols-2">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center gap-3 bg-card px-6 py-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <r.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11.5px] text-muted-foreground">{r.label}</dt>
                    <dd className="truncate text-[13.5px] font-semibold">{r.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>

          {/* Lối tắt */}
          <div className="grid gap-3 sm:grid-cols-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={cn(panel, "flex items-center gap-3 px-5 py-4 no-underline transition-colors hover:bg-secondary")}>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                  <l.icon className="h-4 w-4 text-foreground" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-foreground">{l.label}</span>
                  <span className="block text-[12px] text-muted-foreground">{l.desc}</span>
                </span>
              </Link>
            ))}
          </div>

          {/* Bảo mật */}
          <section className={cn(panel, "flex flex-wrap items-center gap-4 px-6 py-5")}>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <KeyRound className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Mật khẩu</p>
              <p className="text-[12px] text-muted-foreground">Đổi mật khẩu bằng mã xác thực gửi tới {user.email}</p>
            </div>
            <Link
              href={`/auth/forgot-password?email=${encodeURIComponent(user.email)}`}
              className="flex h-10 items-center rounded-full bg-secondary px-4 text-[13px] font-semibold text-foreground no-underline hover:bg-accent"
            >
              Đổi mật khẩu
            </Link>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          {role === "landlord" && (
            <div id="bank-account" className="scroll-mt-24">
              <BankAccountSection userName={user.name} />
            </div>
          )}
          <button
            type="button"
            onClick={async () => {
              if (!(await ask({ title: "Đăng xuất khỏi tài khoản?", confirmLabel: "Đăng xuất", danger: true }))) return;
              logout();
              router.push("/auth/login");
            }}
            className={cn(panel, "flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-secondary cursor-pointer")}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4E1DB] text-[#86402F] dark:bg-[#3A211B] dark:text-[#E3AE9F]">
              <LogOut className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[13.5px] font-semibold">Đăng xuất</span>
              <span className="block text-[12px] text-muted-foreground">Thoát khỏi {base === "/admin" ? "trang quản trị" : "khu chủ trọ"}</span>
            </span>
          </button>
        </aside>
      </div>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={{ name: user.name, email: user.email, phone: user.phone ?? "" }}
        onSave={updateProfile}
      />
    </div>
  );
};
