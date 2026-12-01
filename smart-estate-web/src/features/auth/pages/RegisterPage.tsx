"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { authHref, safeNextPath } from "@/features/auth/context/AuthPromptContext";
import { User, Mail, Lock, UserPlus, Loader2, Phone, Eye, EyeOff } from "lucide-react";
import type { UserRole } from "@/features/auth/types/auth.types";
import { useAuth } from "@/features/auth/context/AuthContext";
import { PASSWORD_MAX, PASSWORD_MIN, PHONE_RE } from "@/features/auth/api/auth.api";
import { GoogleLoginButton } from "@/features/auth/components/GoogleLoginButton";
import {
  AuthDivider,
  AuthField,
  AuthLogo,
  authLinkCls,
  authPrimaryBtnCls,
  redirectAfterAuth,
  verifyHref,
} from "@/features/auth/components/AuthUi";
import { toast, toastError } from "@/lib/toast";

// Chỉ 2 vai trò được tự đăng ký. Tài khoản Quản trị do admin tạo ở trang quản trị (thêm nhân viên).
type RegisterRole = Exclude<UserRole, "admin">;
const REGISTER_ROLES: { value: RegisterRole; label: string }[] = [
  { value: "user", label: "Người Dùng" },
  { value: "landlord", label: "Chủ Trọ" },
];

export const RegisterPage = () => {
  const { register } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname.includes("/auth/login");
  const next = safeNextPath(useSearchParams().get("next"));

  const [selectedRole, setSelectedRole] = useState<RegisterRole>("user");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Đăng ký (POST /auth/register) → BE gửi OTP về email → sang trang nhập mã
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneDigits = phone.replace(/\s/g, "");
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      toast.error("Mật khẩu chưa hợp lệ", { description: `Mật khẩu cần từ ${PASSWORD_MIN} đến ${PASSWORD_MAX} ký tự.` });
      return;
    }
    if (phoneDigits && !PHONE_RE.test(phoneDigits)) {
      toast.error("Số điện thoại chưa hợp lệ", { description: "Số di động gồm 10 chữ số, bắt đầu bằng 0 (có thể để trống)." });
      return;
    }
    setSubmitting(true);
    try {
      await register({ fullName: name.trim(), email: email.trim(), password, role: selectedRole, phone: phoneDigits || undefined });
      toast.success("Đã tạo tài khoản", { description: `Mã xác minh đã được gửi tới ${email.trim()}.` });
      router.push(verifyHref(email.trim(), next));
    } catch (err) {
      toastError(err, "Đăng ký thất bại");
      setSubmitting(false);
    }
  };

  const roleTabIndex = REGISTER_ROLES.findIndex((r) => r.value === selectedRole);

  return (
    <div className="flex flex-col w-full">
      <AuthLogo className="mb-4" />

      {/* ── Tabs: Đăng nhập / Đăng ký ── */}
      <div className="relative flex bg-zinc-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl mb-5 border border-zinc-200/50 dark:border-zinc-700/50">
        <div
          className="absolute top-1.5 bottom-1.5 w-[calc(50%-12px)] bg-white dark:bg-zinc-700/90 rounded-xl shadow-sm border border-zinc-200/60 dark:border-zinc-600/60 transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(${isLogin ? "0" : "calc(100% + 12px)"})` }}
        />
        <Link
          href={authHref("login", next)}
          className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 py-2 text-[13px] font-semibold transition-all duration-200 no-underline ${
            isLogin ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          }`}
        >
          Đăng nhập
        </Link>
        <Link
          href={authHref("register", next)}
          className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 py-2 text-[13px] font-semibold transition-all duration-200 no-underline ${
            !isLogin ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          }`}
        >
          Đăng ký
        </Link>
      </div>

      {/* ── Heading ── */}
      <div className="mb-4">
        <h1 className="text-[1.6rem] font-extrabold text-zinc-900 dark:text-white leading-tight tracking-tight mb-1">
          Tạo tài khoản mới
        </h1>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Mã xác minh 6 số sẽ được gửi tới email của bạn.</p>
      </div>

      {/* ── Vai trò ── */}
      <div className="relative flex bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200/50 dark:border-zinc-700/50 mb-4">
        <div
          className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white dark:bg-zinc-700/90 rounded-lg shadow-sm border border-zinc-200/60 dark:border-zinc-600/60 transition-transform duration-300 ease-in-out"
          // 2 tab: thanh trượt rộng 1/2 (trừ padding), cách mép trái 4px (= p-1), trượt 100% để sang tab 2
          style={{ transform: `translateX(${roleTabIndex * 100}%)`, left: "4px" }}
        />
        {REGISTER_ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => setSelectedRole(r.value)}
            className={`relative z-10 flex-1 py-1.5 text-[12px] font-semibold transition-all duration-200 cursor-pointer ${
              selectedRole === r.value ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 mb-4">
        {/* Họ tên + số điện thoại cùng một hàng */}
        <div className="grid grid-cols-2 gap-3">
          <AuthField
            id="register-name"
            icon={User}
            aria-label="Họ và tên"
            type="text"
            required
            maxLength={200}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Họ và tên"
          />
          <AuthField
            id="register-phone"
            icon={Phone}
            aria-label="Số điện thoại (không bắt buộc)"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={12}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="SĐT (tùy chọn)"
          />
        </div>

        <AuthField
          id="register-email"
          icon={Mail}
          aria-label="Địa chỉ Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email: name@smartestate.vn"
        />

        <AuthField
          id="register-password"
          icon={Lock}
          aria-label="Mật khẩu"
          type={showPass ? "text" : "password"}
          required
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={`Mật khẩu (tối thiểu ${PASSWORD_MIN} ký tự)`}
          right={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors p-1 cursor-pointer"
              aria-label={showPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <button type="submit" disabled={submitting} className={authPrimaryBtnCls}>
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
          <span>{submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</span>
        </button>
      </form>

      {/* ── Google: tạo tài khoản theo vai trò đang chọn ── */}
      <div className="flex flex-col gap-3 mb-4">
        <AuthDivider />
        <GoogleLoginButton role={selectedRole} onSuccess={(u) => router.push(redirectAfterAuth(u.role, next))} />
      </div>

      {/* ── Sign in link ── */}
      <p className="text-center text-[12.5px] text-zinc-500 dark:text-zinc-400">
        Đã có tài khoản?{" "}
        <Link href={authHref("login", next)} className={`${authLinkCls} ml-1`}>
          Đăng nhập ngay
        </Link>
      </p>
    </div>
  );
};
