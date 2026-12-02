"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Mail, MailCheck, RotateCw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { AUTH_ERROR, OTP_RE, OTP_RESEND_COOLDOWN, authApi } from "@/features/auth/api/auth.api";
import { authHref, safeNextPath } from "@/features/auth/context/AuthPromptContext";
import {
  AuthField,
  AuthHeading,
  AuthLogo,
  authLinkCls,
  authPrimaryBtnCls,
  redirectAfterAuth,
} from "@/features/auth/components/AuthUi";
import { ApiError } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";

const LEN = 6;

/** 6 ô nhập số, hỗ trợ dán cả mã và lùi bằng Backspace */
const OtpInput = ({ value, onChange, disabled, invalid }: { value: string; onChange: (v: string) => void; disabled?: boolean; invalid?: boolean }) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LEN }, (_, i) => value[i] ?? "");

  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, LEN));
  };

  return (
    <div className="flex justify-center gap-2.5">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Số thứ ${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          maxLength={LEN}
          disabled={disabled}
          value={d}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "");
            if (!raw) return setAt(i, "");
            if (raw.length > 1) {
              // Dán hoặc trình duyệt tự điền cả mã
              const merged = (value.slice(0, i) + raw).slice(0, LEN);
              onChange(merged);
              refs.current[Math.min(merged.length, LEN - 1)]?.focus();
              return;
            }
            setAt(i, raw);
            if (i < LEN - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) {
              setAt(i - 1, "");
              refs.current[i - 1]?.focus();
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < LEN - 1) refs.current[i + 1]?.focus();
          }}
          className={`w-12 h-14 text-center text-[20px] font-bold tabular-nums rounded-xl border bg-[#F6F5F2] dark:bg-zinc-900/90 text-zinc-900 dark:text-zinc-100 outline-none transition-all focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-900 dark:focus:border-zinc-100 focus:ring-4 focus:ring-zinc-900/5 dark:focus:ring-white/5 disabled:opacity-60 ${
            invalid ? "border-red-300 dark:border-red-800" : "border-zinc-200 dark:border-zinc-700/80"
          }`}
        />
      ))}
    </div>
  );
};

/** Bước 2 của đăng ký: nhập OTP gửi qua email (POST /auth/verify-otp) → đăng nhập luôn */
export const VerifyOtpPage = () => {
  const { verifyOtp } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const emailParam = params.get("email") ?? "";

  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState("");
  /** Mã vừa nhập sai → viền đỏ các ô */
  const [invalid, setInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  // Vừa đăng ký / vừa gửi mã ở trang trước → bắt đầu đếm ngược luôn
  const [cooldown, setCooldown] = useState(emailParam ? OTP_RESEND_COOLDOWN : 0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const needEmail = () => toast.error("Thiếu email", { description: "Nhập email đã dùng để đăng ký." });

  const submit = async (code = otp) => {
    if (!email.trim()) return needEmail();
    if (!OTP_RE.test(code)) return toast.error("Mã chưa đủ", { description: "Mã xác minh gồm đúng 6 chữ số." });
    setSubmitting(true);
    try {
      const user = await verifyOtp(email.trim(), code);
      toast.success("Xác minh thành công", { description: "Tài khoản đã được kích hoạt." });
      router.push(redirectAfterAuth(user.role, next));
    } catch (err) {
      if (err instanceof ApiError && err.code === AUTH_ERROR.OTP_INVALID) {
        setInvalid(true);
        toast.error("Mã không đúng hoặc đã hết hạn", {
          description: "Mã có hiệu lực 5 phút và bị hủy sau 5 lần nhập sai — hãy gửi lại mã mới nếu cần.",
        });
      } else toastError(err, "Xác minh thất bại");
      setOtp("");
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (!email.trim()) return needEmail();
    setResending(true);
    try {
      await authApi.resendOtp(email.trim());
      toast.success("Đã gửi mã mới", { description: `Kiểm tra hộp thư ${email.trim()} (cả mục Spam).` });
      setOtp("");
      setInvalid(false);
      setCooldown(OTP_RESEND_COOLDOWN);
    } catch (err) {
      if (err instanceof ApiError && err.code === AUTH_ERROR.OTP_RESEND_TOO_SOON) {
        toast.warning("Bạn vừa yêu cầu gửi mã", { description: "Vui lòng đợi thêm ít giây rồi thử lại." });
        setCooldown((c) => Math.max(c, 15));
      } else toastError(err, "Không gửi lại được mã");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col w-full">
      <AuthLogo center className="mb-8" />

      <AuthHeading icon={MailCheck} title="Xác minh email">
        {emailParam ? (
          <>
            Chúng tôi đã gửi mã gồm 6 chữ số tới <b className="text-zinc-800 dark:text-zinc-200">{emailParam}</b>. Mã có hiệu lực trong 5 phút.
          </>
        ) : (
          "Nhập email đã đăng ký và mã gồm 6 chữ số chúng tôi gửi tới hộp thư của bạn."
        )}
      </AuthHeading>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-4 mb-5"
      >
        {!emailParam && (
          <AuthField
            id="verify-email"
            icon={Mail}
            label="Địa chỉ Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@smartestate.vn"
          />
        )}

        <div className="flex flex-col gap-1.5">
          <span className="text-center text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-300">Nhập mã gồm 6 chữ số</span>
          <OtpInput
            value={otp}
            disabled={submitting}
            invalid={invalid}
            onChange={(v) => {
              setOtp(v);
              setInvalid(false);
              // Đủ 6 số thì tự gửi
              if (v.length === LEN && OTP_RE.test(v) && email.trim()) submit(v);
            }}
          />
        </div>

        <button type="submit" disabled={submitting || otp.length < LEN} className={authPrimaryBtnCls}>
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
          {submitting ? "Đang xác minh..." : "Xác minh & đăng nhập"}
        </button>
      </form>

      <div className="flex items-center justify-center gap-1.5 text-[12.5px] text-zinc-500 dark:text-zinc-400 mb-6">
        Chưa nhận được mã?
        <button
          type="button"
          onClick={resend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-1 font-bold text-zinc-900 dark:text-white hover:underline underline-offset-2 cursor-pointer disabled:cursor-not-allowed disabled:no-underline disabled:text-zinc-400 dark:disabled:text-zinc-500"
        >
          {resending ? <Loader2 size={13} className="animate-spin" /> : <RotateCw size={13} />}
          {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : "Gửi lại mã"}
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 text-[12.5px] text-zinc-500 dark:text-zinc-400">
        <Link href={authHref("register", next)} className={`${authLinkCls} inline-flex items-center gap-1`}>
          <ArrowLeft size={14} /> Đăng ký bằng email khác
        </Link>
        <span className="text-zinc-300 dark:text-zinc-700">·</span>
        <Link href={authHref("login", next)} className={authLinkCls}>
          Đăng nhập
        </Link>
      </div>
    </div>
  );
};
