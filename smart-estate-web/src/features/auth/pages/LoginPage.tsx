"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { authHref, safeNextPath } from "@/features/auth/context/AuthPromptContext";
import { Mail, Lock, Eye, EyeOff, Building2, Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { AUTH_ERROR, authApi } from "@/features/auth/api/auth.api";
import { GoogleLoginButton } from "@/features/auth/components/GoogleLoginButton";
import { redirectAfterAuth, verifyHref } from "@/features/auth/components/AuthUi";
import { ApiError } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";

export const LoginPage = () => {
  const { login } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname.includes("/auth/login");
  // Trang khách đang xem trước khi bị mời đăng nhập (?next=/properties/12)
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  // Bị admin khóa khi đang dùng (AuthContext đẩy về đây với ?locked=1) hoặc đăng nhập bằng tài khoản đã khóa
  const [locked, setLocked] = useState(params.get("locked") === "1");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /** Gửi mã mới rồi sang trang nhập OTP. 429 = mã vừa gửi vẫn còn hiệu lực, vẫn sang trang nhập. */
  const goVerify = async (addr: string) => {
    try {
      await authApi.resendOtp(addr);
    } catch (err) {
      if (!(err instanceof ApiError && err.code === AUTH_ERROR.OTP_RESEND_TOO_SOON)) {
        toastError(err, "Không gửi được mã xác minh");
        return;
      }
    }
    router.push(verifyHref(addr, next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      router.push(redirectAfterAuth(user.role, next));
    } catch (err) {
      // Đúng mật khẩu nhưng email chưa xác minh (403) → mời nhập OTP
      if (err instanceof ApiError && err.code === AUTH_ERROR.EMAIL_NOT_VERIFIED) {
        const addr = email.trim();
        toast.warning("Email chưa được xác minh", {
          description: `Nhập mã OTP gồm 6 số gửi tới ${addr} để kích hoạt tài khoản.`,
          action: { label: "Gửi mã & xác minh ngay", onClick: () => goVerify(addr) },
        });
      } else if (err instanceof ApiError && err.code === AUTH_ERROR.ACCOUNT_LOCKED) {
        setLocked(true);
        toast.error("Tài khoản của bạn hiện đã bị khóa", { description: "Liên hệ bộ phận hỗ trợ Smart Estate để được mở khóa." });
      } else toastError(err, "Đăng nhập thất bại");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full">
      {/* ── Logo ── */}
      <Link href="/" className="flex items-center gap-2.5 mb-4 no-underline group">
        <div className="w-9 h-9 rounded-xl bg-zinc-900 dark:bg-white flex items-center justify-center shadow-md dark:shadow-[0_0_20px_rgba(255,255,255,0.25)] group-hover:scale-105 transition-all">
          <Building2 size={18} className="text-white dark:text-zinc-950" />
        </div>
        <span className="font-extrabold text-[1.15rem] text-zinc-900 dark:text-white tracking-tight">
          Smart Estate
        </span>
      </Link>

      {/* ── Tabs: Đăng nhập / Đăng ký ── */}
      <div className="relative flex bg-zinc-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl mb-6 border border-zinc-200/50 dark:border-zinc-700/50">
        <div
          className="absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white dark:bg-zinc-700/90 rounded-xl shadow-sm border border-zinc-200/60 dark:border-zinc-600/60 transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(${isLogin ? "0" : "calc(100% + 12px)"})` }}
        />
        <Link
          href={authHref("login", next)}
          className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold transition-all duration-200 no-underline ${
            isLogin ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          }`}
        >
          Đăng nhập
        </Link>
        <Link
          href={authHref("register", next)}
          className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold transition-all duration-200 no-underline ${
            !isLogin ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
          }`}
        >
          Đăng ký
        </Link>
      </div>

      {/* ── Heading ── */}
      <div className="mb-6">
        <h1 className="text-[1.75rem] font-extrabold text-zinc-900 dark:text-white leading-tight tracking-tight mb-1.5">
          Welcome back!
        </h1>
        <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400">
          Vui lòng nhập thông tin để truy cập tài khoản.
        </p>
      </div>

      {locked && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="text-[13.5px] font-bold">Tài khoản của bạn hiện đã bị khóa</p>
            <p className="text-[12.5px] leading-snug opacity-90">
              Bạn đã bị đăng xuất. Nếu cho rằng đây là nhầm lẫn, vui lòng liên hệ bộ phận hỗ trợ Smart Estate để được mở khóa.
            </p>
          </div>
        </div>
      )}

      {/* ── Form ── */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 mb-1.5">
        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-300">
            Địa chỉ Email
          </label>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 pointer-events-none">
              <Mail size={16} />
            </div>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@smartestate.vn"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-[#F6F5F2] dark:bg-zinc-900/90 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-900 dark:focus:border-zinc-100 focus:ring-4 focus:ring-zinc-900/5 dark:focus:ring-white/5"
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between items-center">
            <label className="text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-300">
              Mật khẩu
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-[12px] font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors no-underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 pointer-events-none">
              <Lock size={16} />
            </div>
            <input
              id="login-password"
              type={showPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-[#F6F5F2] dark:bg-zinc-900/90 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-900 dark:focus:border-zinc-100 focus:ring-4 focus:ring-zinc-900/5 dark:focus:ring-white/5"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors p-1"
              aria-label="Toggle password"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Submit */}
        <button
          id="login-submit"
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-3 mt-1.5 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-100 text-white dark:text-zinc-950 text-[14px] font-bold tracking-wide shadow-[0_4px_16px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_24px_rgba(255,255,255,0.18)] transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {submitting && <Loader2 size={16} className="animate-spin" />}
          {submitting ? "Đang đăng nhập..." : "Đăng Nhập"}
        </button>
      </form>

      {/* ── OR Divider ── */}
      <div className="flex items-center gap-3 mb-1.5">
        <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
        <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 tracking-widest uppercase">
          Hoặc
        </span>
        <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
      </div>

      {/* ── Google ── */}
      <div className="mb-6">
        <GoogleLoginButton onSuccess={(u) => router.push(redirectAfterAuth(u.role, next))} />
      </div>

      {/* ── Sign up link ── */}
      <p className="text-center text-[12.5px] text-zinc-500 dark:text-zinc-400">
        Chưa có tài khoản?{" "}
        <Link
          href={authHref("register", next)}
          className="font-bold text-zinc-900 dark:text-white hover:underline no-underline transition-colors underline-offset-2 ml-1"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
};
