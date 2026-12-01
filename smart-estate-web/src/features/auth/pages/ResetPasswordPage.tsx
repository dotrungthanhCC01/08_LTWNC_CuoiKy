"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, LockKeyhole, ShieldAlert } from "lucide-react";
import { AUTH_ERROR, PASSWORD_MAX, PASSWORD_MIN, authApi } from "@/features/auth/api/auth.api";
import { useAuth } from "@/features/auth/context/AuthContext";
import { AuthField, AuthHeading, AuthLogo, authLinkCls, authPrimaryBtnCls } from "@/features/auth/components/AuthUi";
import { ApiError } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";

/** Trang nhận link trong email (?token=…) → POST /auth/reset-password. BE thu hồi mọi phiên đăng nhập cũ. */
export const ResetPasswordPage = () => {
  const token = useSearchParams().get("token") ?? "";
  const { isAuthenticated, logout } = useAuth();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(!token);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
      return toast.error("Mật khẩu chưa hợp lệ", { description: `Mật khẩu cần từ ${PASSWORD_MIN} đến ${PASSWORD_MAX} ký tự.` });
    if (password !== confirm) return toast.error("Mật khẩu nhập lại không khớp");
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      // Mọi phiên cũ đã bị thu hồi → xóa phiên trên trình duyệt này
      if (isAuthenticated) logout();
      toast.success("Đã đổi mật khẩu");
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === AUTH_ERROR.RESET_TOKEN_INVALID) setTokenInvalid(true);
      else toastError(err, "Không đổi được mật khẩu");
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = (
    <button
      type="button"
      onClick={() => setShow((v) => !v)}
      className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors p-1 cursor-pointer"
      aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
    >
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <div className="flex flex-col w-full">
      <AuthLogo center className="mb-8" />

      {done ? (
        <>
          <AuthHeading icon={CheckCircle2} title="Đã đổi mật khẩu">
            Mật khẩu mới đã được lưu. Vì lý do an toàn, mọi thiết bị đang đăng nhập đã bị đăng xuất.
          </AuthHeading>
          <Link href="/auth/login" className={`${authPrimaryBtnCls} no-underline`}>
            Đăng nhập với mật khẩu mới
          </Link>
        </>
      ) : tokenInvalid ? (
        <>
          <AuthHeading icon={ShieldAlert} title="Link không còn hiệu lực">
            Link đặt lại mật khẩu không đúng, đã hết hạn (15 phút) hoặc đã được dùng. Hãy yêu cầu một link mới.
          </AuthHeading>
          <Link href="/auth/forgot-password" className={`${authPrimaryBtnCls} no-underline mb-6`}>
            Gửi lại link đặt mật khẩu
          </Link>
          <p className="text-center text-[12.5px]">
            <Link href="/auth/login" className={`${authLinkCls} inline-flex items-center gap-1`}>
              <ArrowLeft size={14} /> Quay lại đăng nhập
            </Link>
          </p>
        </>
      ) : (
        <>
          <AuthHeading icon={LockKeyhole} title="Đặt mật khẩu mới">
            Chọn mật khẩu từ {PASSWORD_MIN} ký tự trở lên mà bạn chưa dùng ở nơi khác.
          </AuthHeading>
          <form onSubmit={submit} className="flex flex-col gap-4 mb-6">
            <AuthField
              id="reset-password"
              icon={Lock}
              label="Mật khẩu mới"
              type={show ? "text" : "password"}
              required
              autoFocus
              autoComplete="new-password"
              maxLength={PASSWORD_MAX}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={`Tối thiểu ${PASSWORD_MIN} ký tự`}
              right={toggle}
            />
            <AuthField
              id="reset-confirm"
              icon={Lock}
              label="Nhập lại mật khẩu mới"
              type={show ? "text" : "password"}
              required
              autoComplete="new-password"
              maxLength={PASSWORD_MAX}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Nhập lại mật khẩu"
            />
            <button type="submit" disabled={submitting} className={authPrimaryBtnCls}>
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Đang lưu..." : "Đổi mật khẩu"}
            </button>
          </form>
          <p className="text-center text-[12.5px]">
            <Link href="/auth/login" className={`${authLinkCls} inline-flex items-center gap-1`}>
              <ArrowLeft size={14} /> Quay lại đăng nhập
            </Link>
          </p>
        </>
      )}
    </div>
  );
};
