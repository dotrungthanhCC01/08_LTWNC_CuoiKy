"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Loader2, User } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { AUTH_ERROR } from "@/features/auth/api/auth.api";
import type { AuthUser, UserRole } from "@/features/auth/types/auth.types";
import { ApiError } from "@/lib/axios";
import { toast, toastError } from "@/lib/toast";

/**
 * Đăng nhập Google: Google Identity Services trả ID token → POST /auth/google.
 * Cần NEXT_PUBLIC_GOOGLE_CLIENT_ID (trùng GOOGLE_CLIENT_ID của identity-service).
 * Lần đầu đăng nhập BE yêu cầu vai trò (IDENTITY_ROLE_REQUIRED) → hiện ô chọn vai trò.
 */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

type SelfRole = Exclude<UserRole, "admin">;

interface GoogleId {
  initialize: (cfg: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup" }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
  prompt: () => void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let gsiLoading: Promise<void> | null = null;
const loadGsi = () =>
  (gsiLoading ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gsiLoading = null;
      reject(new Error("Không tải được thư viện Google"));
    };
    document.head.appendChild(s);
  }));

const ROLE_CHOICES: { value: SelfRole; label: string; desc: string; icon: typeof User }[] = [
  { value: "user", label: "Người Dùng", desc: "Tìm và thuê phòng", icon: User },
  { value: "landlord", label: "Chủ Trọ", desc: "Đăng tin cho thuê", icon: Building2 },
];

export const GoogleLoginButton = ({
  role,
  onSuccess,
}: {
  /** Vai trò đã chọn sẵn (trang Đăng ký). Không có: hỏi khi BE yêu cầu. */
  role?: SelfRole;
  onSuccess: (user: AuthUser) => void;
}) => {
  const { loginWithGoogle } = useAuth();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  // Giữ giá trị mới nhất cho callback của Google (đăng ký một lần)
  const latest = useRef({ role, onSuccess, loginWithGoogle });
  useEffect(() => {
    latest.current = { role, onSuccess, loginWithGoogle };
  });

  const submit = async (idToken: string, chosen?: SelfRole) => {
    const { onSuccess, loginWithGoogle } = latest.current;
    setBusy(true);
    try {
      const user = await loginWithGoogle(idToken, chosen);
      setPendingToken(null);
      onSuccess(user);
    } catch (err) {
      if (err instanceof ApiError && err.code === AUTH_ERROR.ROLE_REQUIRED) {
        setPendingToken(idToken);
      } else {
        setPendingToken(null);
        toastError(err, "Đăng nhập Google thất bại");
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGsi()
      .then(() => {
        const el = overlayRef.current;
        if (cancelled || !el || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: "popup",
          callback: (r) => submit(r.credential, latest.current.role),
        });
        // Nút thật của Google nằm trong suốt phía trên nút của trang để giữ đúng giao diện
        window.google.accounts.id.renderButton(el, {
          type: "standard",
          size: "large",
          text: "continue_with",
          width: Math.min(400, Math.max(200, Math.round(el.offsetWidth))),
        });
      })
      .catch((e: Error) => toast.error("Đăng nhập Google lỗi", { description: e.message }));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleClick = () => {
    if (!CLIENT_ID) {
      toast.error("Đăng nhập Google chưa được cấu hình", { description: "Thiếu NEXT_PUBLIC_GOOGLE_CLIENT_ID trong .env của web." });
      return;
    }
    // Phần nút ngoài vùng nút Google (khung rộng hơn 400px): thử One Tap
    window.google?.accounts.id.prompt();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <button
          type="button"
          onClick={handleClick}
          disabled={busy}
          className="flex items-center justify-center gap-2.5 w-full py-2.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/80 text-[13px] font-semibold text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 shadow-sm transition-all duration-200 cursor-pointer disabled:opacity-60"
        >
          {busy ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
              <path d="M17.64 9.2045c0-.638-.0573-1.252-.164-1.8409H9v3.4814h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9082C16.6582 14.252 17.64 11.9455 17.64 9.2045z" fill="#4285F4" />
              <path d="M9 18c2.43 0 4.4673-.8064 5.9564-2.1818l-2.9082-2.2582c-.8064.54-1.8382.8591-3.0482.8591-2.3427 0-4.3282-1.5818-5.0373-3.7082H.9573v2.3318C2.4382 15.9836 5.4818 18 9 18z" fill="#34A853" />
              <path d="M3.9627 10.71c-.18-.54-.2836-1.1182-.2836-1.71s.1036-1.17.2836-1.71V4.9582H.9573C.3477 6.1682 0 7.5436 0 9s.3477 2.8318.9573 4.0418L3.9627 10.71z" fill="#FBBC05" />
              <path d="M9 3.5791c1.3214 0 2.5077.4545 3.4405 1.346l2.5814-2.5814C13.4627.8918 11.4255 0 9 0 5.4818 0 2.4382 2.0164.9573 4.9582L3.9627 7.29C4.6718 5.1636 6.6573 3.5791 9 3.5791z" fill="#EA4335" />
            </svg>
          )}
          Tiếp tục với Google
        </button>
        {CLIENT_ID && (
          <div
            ref={overlayRef}
            aria-hidden
            className={`absolute inset-0 flex items-center justify-center overflow-hidden rounded-xl opacity-[0.01] [&_iframe]:!m-0 ${busy ? "pointer-events-none" : ""}`}
          />
        )}
      </div>

      {/* Lần đầu đăng nhập Google: chọn vai trò */}
      {pendingToken && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-700/80 bg-[#F6F5F2] dark:bg-zinc-900/90 p-3.5">
          <p className="text-[12.5px] font-semibold text-zinc-800 dark:text-zinc-100 mb-0.5">Lần đầu đăng nhập bằng Google</p>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mb-3">Chọn loại tài khoản bạn muốn tạo.</p>
          <div className="grid grid-cols-2 gap-2">
            {ROLE_CHOICES.map((r) => (
              <button
                key={r.value}
                type="button"
                disabled={busy}
                onClick={() => submit(pendingToken, r.value)}
                className="flex items-center gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-3 py-2.5 text-left hover:border-zinc-900 dark:hover:border-zinc-100 transition-colors cursor-pointer disabled:opacity-60"
              >
                <r.icon size={16} className="text-zinc-500 shrink-0" />
                <span>
                  <span className="block text-[12.5px] font-semibold text-zinc-900 dark:text-white">{r.label}</span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">{r.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
