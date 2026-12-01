"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Building2, type LucideIcon } from "lucide-react";
import type { UserRole } from "@/features/auth/types/auth.types";

/** Thành phần dùng chung cho các trang /auth/* (cùng style với trang Đăng nhập / Đăng ký) */

export const ROLE_REDIRECT: Record<UserRole, string> = {
  user: "/home",
  landlord: "/landlord",
  admin: "/admin",
};

/** Người dùng quay lại trang đang xem; chủ trọ/admin về trang quản lý của mình */
export const redirectAfterAuth = (role: UserRole, next: string | null) =>
  role === "user" && next ? next : ROLE_REDIRECT[role];

/** Link trang nhập OTP, giữ email và trang quay lại */
export const verifyHref = (email: string, next?: string | null) => {
  const q = new URLSearchParams({ email });
  if (next) q.set("next", next);
  return `/auth/verify-otp?${q}`;
};

export const authInputCls =
  "w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-[#F6F5F2] dark:bg-zinc-900/90 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-900 dark:focus:border-zinc-100 focus:ring-4 focus:ring-zinc-900/5 dark:focus:ring-white/5";

export const authPrimaryBtnCls =
  "w-full flex items-center justify-center gap-2 py-3 mt-1.5 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-100 text-white dark:text-zinc-950 text-[14px] font-bold tracking-wide shadow-[0_4px_16px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_24px_rgba(255,255,255,0.18)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0";

export const authLinkCls =
  "font-bold text-zinc-900 dark:text-white hover:underline no-underline transition-colors underline-offset-2";

/** `center`: dùng cho các trang một bước (OTP, quên / đặt lại mật khẩu) */
export const AuthLogo = ({ center = false, className = "mb-6" }: { center?: boolean; className?: string }) => (
  <Link
    href="/"
    className={`flex items-center gap-2.5 no-underline group ${center ? "self-center" : "self-start"} ${className}`}
  >
    <div className="w-9 h-9 rounded-xl bg-zinc-900 dark:bg-white flex items-center justify-center shadow-md dark:shadow-[0_0_20px_rgba(255,255,255,0.25)] group-hover:scale-105 transition-all">
      <Building2 size={18} className="text-white dark:text-zinc-950" />
    </div>
    <span className="font-extrabold text-[1.15rem] text-zinc-900 dark:text-white tracking-tight">Smart Estate</span>
  </Link>
);

/** Icon + tiêu đề + mô tả, mặc định căn giữa */
export const AuthHeading = ({
  icon: Icon,
  title,
  children,
  center = true,
}: {
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  center?: boolean;
}) => (
  <div className={`mb-7 ${center ? "flex flex-col items-center text-center" : ""}`}>
    {Icon && (
      <div className="w-14 h-14 mb-4 rounded-full bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/60 dark:border-zinc-700/60 flex items-center justify-center">
        <Icon size={22} className="text-zinc-800 dark:text-zinc-100" />
      </div>
    )}
    <h1 className="text-[1.75rem] font-extrabold text-zinc-900 dark:text-white leading-tight tracking-tight mb-2">{title}</h1>
    {children && (
      <p className={`text-[13.5px] text-zinc-500 dark:text-zinc-400 leading-relaxed ${center ? "max-w-[320px]" : ""}`}>{children}</p>
    )}
  </div>
);

export const AuthField = ({
  icon: Icon,
  label,
  hint,
  right,
  ...input
}: {
  icon: LucideIcon;
  /** Không có nhãn (form gọn): nhớ truyền `aria-label` */
  label?: ReactNode;
  hint?: ReactNode;
  right?: ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="flex flex-col gap-1.5">
    {label && (
      <label htmlFor={input.id} className="text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-300">
        {label}
      </label>
    )}
    <div className="relative">
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 pointer-events-none">
        <Icon size={16} />
      </div>
      <input {...input} className={`${authInputCls} ${right ? "pr-10" : ""}`} />
      {right && <div className="absolute right-3 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
    {hint && <p className="text-[11.5px] text-zinc-400 dark:text-zinc-500">{hint}</p>}
  </div>
);

export const AuthDivider = ({ label = "Hoặc" }: { label?: string }) => (
  <div className="flex items-center gap-3 my-1.5">
    <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
    <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 tracking-widest uppercase">{label}</span>
    <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
  </div>
);
