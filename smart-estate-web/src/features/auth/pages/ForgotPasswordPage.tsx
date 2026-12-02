"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, Mail, MailCheck, Send } from "lucide-react";
import { authApi } from "@/features/auth/api/auth.api";
import { AuthField, AuthHeading, AuthLogo, authLinkCls, authPrimaryBtnCls } from "@/features/auth/components/AuthUi";
import { toast, toastError } from "@/lib/toast";

/** POST /auth/forgot-password: BE luôn trả 202 và gửi link đặt lại (hiệu lực 15 phút) nếu email có tài khoản */
export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      if (sentTo) toast.success("Đã gửi lại email", { description: `Kiểm tra hộp thư ${email.trim()}.` });
      setSentTo(email.trim());
    } catch (err) {
      toastError(err, "Không gửi được yêu cầu");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full">
      <AuthLogo center className="mb-8" />

      {sentTo ? (
        <>
          <AuthHeading icon={MailCheck} title="Kiểm tra hộp thư">
            Nếu <b className="text-zinc-800 dark:text-zinc-200">{sentTo}</b> đã đăng ký tài khoản, bạn sẽ nhận được email kèm
            đường link đặt lại mật khẩu. Link có hiệu lực trong 15 phút và chỉ dùng được một lần.
          </AuthHeading>
          <div className="flex flex-col gap-3 mb-6">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-[#F6F5F2] dark:bg-zinc-900/90 px-4 py-3 text-center text-[12.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Không thấy email? Kiểm tra thư mục <b>Spam</b> / <b>Quảng cáo</b>, hoặc gửi lại yêu cầu.
            </div>
            <button type="button" onClick={() => send()} disabled={submitting} className={authPrimaryBtnCls}>
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              Gửi lại email
            </button>
            <button
              type="button"
              onClick={() => setSentTo(null)}
              className="text-[12.5px] font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              Dùng email khác
            </button>
          </div>
        </>
      ) : (
        <>
          <AuthHeading icon={KeyRound} title="Quên mật khẩu?">
            Nhập email đã đăng ký, chúng tôi sẽ gửi đường link để bạn đặt mật khẩu mới.
          </AuthHeading>
          <form onSubmit={send} className="flex flex-col gap-4 mb-6">
            <AuthField
              id="forgot-email"
              icon={Mail}
              label="Địa chỉ Email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@smartestate.vn"
            />
            <button type="submit" disabled={submitting} className={authPrimaryBtnCls}>
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {submitting ? "Đang gửi..." : "Gửi link đặt lại"}
            </button>
          </form>
        </>
      )}

      <p className="text-center text-[12.5px]">
        <Link href="/auth/login" className={`${authLinkCls} inline-flex items-center gap-1`}>
          <ArrowLeft size={14} /> Quay lại đăng nhập
        </Link>
      </p>
    </div>
  );
};
