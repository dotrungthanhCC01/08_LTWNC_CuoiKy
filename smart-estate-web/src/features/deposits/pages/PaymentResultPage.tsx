"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, CreditCard, Loader2, LockKeyhole, XCircle, Undo2 } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authHref } from "@/features/auth/context/AuthPromptContext";
import { useCancelPendingDeposit, useMyDeposits, type RentalDeposit } from "@/features/rental/api/rental.api";
import { readCheckout, rememberCheckout } from "@/features/deposits/lib/pendingCheckout";
import { dt, vnd } from "@/features/rental/lib/labels";
import { ApiError } from "@/lib/axios";
import { cn } from "@/lib/utils";

type Variant = "return" | "cancel";

const PAID_LIKE = new Set(["PAID", "RELEASED", "WITHDRAWN", "REFUND_REQUESTED", "REFUNDED"]);
const SLOW_MS = 60_000;

const noopSubscribe = () => () => {};

/** Đồng hồ chạy mỗi giây (cho đếm ngược giữ chỗ + gợi ý khi chờ webhook lâu) */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
};

/**
 * Trang payOS chuyển về sau khi thanh toán (/payment/return) hoặc khi bấm hủy (/payment/cancel).
 * Không tin tham số trên URL: trạng thái lấy từ BE (GET /deposits/mine, tự hỏi lại mỗi 5 giây khi còn chờ).
 * BE chỉ chuyển đơn sang PAID khi nhận webhook payOS hợp lệ.
 *
 * /payment/cancel: người thuê đã bấm Hủy trên payOS → tự gọi POST /deposits/:id/cancel MỘT lần cho đơn đang chờ,
 * BE hủy link rồi nhả phòng ngay (không chờ hết 10 phút). BE chỉ hủy đơn của chính người đăng nhập.
 */
export const PaymentResultPage = ({ variant }: { variant: Variant }) => {
  const { user } = useAuth();
  const deposits = useMyDeposits(!!user);
  const remembered = useSyncExternalStore(noopSubscribe, readCheckout, () => null);
  const [openedAt] = useState(() => Date.now());
  const now = useNow();
  const cancel = useCancelPendingDeposit();
  const cancelTried = useRef<string | null>(null);

  const list = deposits.data ?? [];
  const recent = (d: RentalDeposit) => now - new Date(d.createdAt).getTime() < 60 * 60 * 1000;
  const found =
    (remembered && list.find((d) => d.id === remembered)) ||
    list.find((d) => d.status === "PENDING_PAYMENT") ||
    list.find(recent);
  // Kết quả hủy có trước khi danh sách đơn kịp tải lại
  const target = found && cancel.data?.id === found.id ? cancel.data : found;

  const pendingId = variant === "cancel" && target?.status === "PENDING_PAYMENT" ? target.id : null;
  const { mutate: cancelDeposit } = cancel;
  useEffect(() => {
    if (!pendingId || cancelTried.current === pendingId) return;
    cancelTried.current = pendingId; // một lần cho mỗi đơn (StrictMode chạy effect hai lần)
    cancelDeposit(pendingId);
  }, [pendingId, cancelDeposit]);

  if (!user) {
    return (
      <Shell>
        <Icon tone="dark"><LockKeyhole className="w-6 h-6" /></Icon>
        <Title>Đăng nhập để xem kết quả thanh toán</Title>
        <Actions>
          <Primary href={authHref("login", `/payment/${variant}`)}>Đăng nhập</Primary>
        </Actions>
      </Shell>
    );
  }

  if (deposits.isLoading) {
    return (
      <Shell>
        <Icon tone="muted"><Loader2 className="w-6 h-6 animate-spin" /></Icon>
        <Title>Đang kiểm tra thanh toán…</Title>
      </Shell>
    );
  }

  if (!target) {
    return (
      <Shell>
        <Icon tone="muted"><CreditCard className="w-6 h-6" /></Icon>
        <Title>Không tìm thấy đơn đặt cọc gần đây</Title>
        <Desc>Xem toàn bộ đơn của bạn ở trang Thanh toán.</Desc>
        <Actions><Primary href="/payment">Về trang Thanh toán</Primary></Actions>
      </Shell>
    );
  }

  const summary = <Summary d={target} />;

  // Tiền đã về (kể cả khi người dùng bấm "Hủy" sau khi đã chuyển khoản)
  if (PAID_LIKE.has(target.status)) {
    return (
      <Shell>
        <Icon tone="success"><CheckCircle2 className="w-7 h-7" /></Icon>
        <Title>Thanh toán thành công</Title>
        <Desc>
          payOS đã xác nhận bạn chuyển khoản thành công. Đơn đang <b>chờ nhận phòng</b>: khi nhận phòng, bạn bấm “Đã nhận phòng”.
          Nếu không thuê nữa, bạn có thể yêu cầu hoàn 70% trong 48 giờ.
        </Desc>
        {summary}
        <Actions><Primary href="/payment">Xem đơn ở trang Thanh toán</Primary></Actions>
      </Shell>
    );
  }

  // Người thuê vừa bấm Hủy trên payOS: đơn đã hủy (hoặc vừa hết hạn cùng lúc) → phòng đã được trả lại
  if (variant === "cancel" && (target.status === "CANCELLED" || target.status === "EXPIRED")) {
    return (
      <Shell>
        <Icon tone="muted"><Undo2 className="w-6 h-6" /></Icon>
        <Title>Đã hủy đặt cọc</Title>
        <Desc>
          Chưa có khoản tiền nào được ghi nhận. Phòng đã được trả lại để người khác có thể đặt. Nếu bạn bấm nhầm, hãy
          đặt cọc lại khi phòng vẫn còn trống.
        </Desc>
        {summary}
        <Actions>
          <Primary href={`/properties/${target.listingId}`}>Đặt cọc lại</Primary>
          <Secondary href="/payment">Trang Thanh toán</Secondary>
        </Actions>
      </Shell>
    );
  }

  if (target.status === "EXPIRED" || target.status === "CANCELLED") {
    return (
      <Shell>
        <Icon tone="muted"><XCircle className="w-7 h-7" /></Icon>
        <Title>{target.status === "EXPIRED" ? "Hết hạn giữ chỗ" : "Không tạo được thanh toán"}</Title>
        <Desc>
          {target.status === "EXPIRED"
            ? "Đơn không được thanh toán trong 10 phút nên phòng đã được nhả. Nếu bạn đã chuyển khoản, hệ thống sẽ ghi nhận là khoản trả trễ để admin xử lý."
            : "Cổng thanh toán gặp lỗi khi tạo link. Bạn có thể đặt cọc lại."}
        </Desc>
        {summary}
        <Actions>
          <Primary href={`/properties/${target.listingId}`}>Xem lại tin đăng</Primary>
          <Secondary href="/payment">Trang Thanh toán</Secondary>
        </Actions>
      </Shell>
    );
  }

  // PENDING_PAYMENT
  const holdEnd = new Date(target.expiresAt ?? new Date(target.createdAt).getTime() + 10 * 60_000).getTime();
  const left = Math.max(0, Math.floor((holdEnd - now) / 1000));
  const mmss = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const slow = now - openedAt > SLOW_MS;

  if (variant === "cancel") {
    // 409: tiền vừa về trước khi hủy kịp → danh sách đơn tự cập nhật sang "Thanh toán thành công"
    const maybePaid = cancel.error instanceof ApiError && cancel.error.status === 409;
    if (cancel.isError && !maybePaid) {
      return (
        <Shell>
          <Icon tone="warning"><Clock3 className="w-6 h-6" /></Icon>
          <Title>Chưa hủy được đặt cọc</Title>
          <Desc>
            Cổng thanh toán chưa phản hồi. Bạn có thể thử lại; nếu không, phòng sẽ tự được trả lại sau{" "}
            <b className="tabular-nums">{mmss}</b>.
          </Desc>
          {summary}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => cancel.mutate(target.id)} className={cn(btn(true), "cursor-pointer")}>
              Thử hủy lại
            </button>
            <Secondary href="/payment">Trang Thanh toán</Secondary>
          </div>
        </Shell>
      );
    }
    return (
      <Shell>
        <Icon tone="muted"><Loader2 className="w-6 h-6 animate-spin" /></Icon>
        <Title>{maybePaid ? "Đang kiểm tra thanh toán…" : "Đang hủy đặt cọc…"}</Title>
        <Desc>
          {maybePaid
            ? "payOS báo đơn này đã được thanh toán. Trang sẽ tự cập nhật trong vài giây."
            : "Hệ thống đang hủy link thanh toán và trả lại phòng."}
        </Desc>
        {summary}
      </Shell>
    );
  }

  return (
    <Shell>
      <Icon tone="warning"><Clock3 className="w-6 h-6" /></Icon>
      <Title>Đang chờ payOS xác nhận…</Title>
      <Desc>
        Trang tự cập nhật khi payOS báo tiền về, thường chỉ vài giây. Đừng chuyển khoản thêm lần nữa.
      </Desc>
      <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-[12px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Giữ chỗ còn <span className="tabular-nums">{mmss}</span>
      </div>
      {slow && (
        <p className="mt-3 max-w-md text-[12px] text-zinc-500 dark:text-zinc-400">
          Đã hơn 1 phút mà chưa có xác nhận. Nếu bạn đã chuyển khoản, có thể webhook payOS chưa tới được máy chủ
          (kiểm tra tunnel và Webhook URL của kênh payOS). Nếu chưa trả, bạn có thể mở lại trang thanh toán.
        </p>
      )}
      {summary}
      <Actions>
        {target.checkoutUrl && (
          <Secondary href={target.checkoutUrl} external onClick={() => rememberCheckout(target.id)}>
            Mở lại trang thanh toán
          </Secondary>
        )}
        <Secondary href="/payment">Trang Thanh toán</Secondary>
      </Actions>
    </Shell>
  );
};

// ─── UI nhỏ ──────────────────────────────────────────────────────────────────
const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="w-full pb-16 pt-6">
    <div className="mx-auto max-w-xl rounded-3xl border border-zinc-200/80 bg-white px-6 py-12 text-center shadow-xs animate-in fade-in slide-in-from-bottom-4 duration-500 dark:border-zinc-800/80 dark:bg-[#151518]">
      <div className="flex flex-col items-center">{children}</div>
    </div>
  </div>
);

const TONES = {
  success: "bg-emerald-500 text-white",
  warning: "bg-amber-500 text-white",
  muted: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300",
  dark: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900",
};

const Icon = ({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) => (
  <span className={cn("flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg", TONES[tone])}>{children}</span>
);

const Title = ({ children }: { children: React.ReactNode }) => (
  <h1 className="mt-4 text-[18px] font-extrabold text-zinc-900 dark:text-white">{children}</h1>
);

const Desc = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-2 max-w-md text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">{children}</p>
);

const Summary = ({ d }: { d: RentalDeposit }) => (
  <dl className="mt-5 w-full max-w-sm divide-y divide-zinc-100 rounded-2xl border border-zinc-200/80 text-left text-[12.5px] dark:divide-zinc-800 dark:border-zinc-800">
    {[
      ["Tin đăng", d.listingTitle],
      ["Số tiền cọc", vnd(d.amountVnd)],
      ["Tạo lúc", dt(d.createdAt)],
      ...(d.paidAt ? [["Thanh toán lúc", dt(d.paidAt)]] : []),
    ].map(([k, v]) => (
      <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5">
        <dt className="text-zinc-500 dark:text-zinc-400">{k}</dt>
        <dd className="truncate font-semibold text-zinc-900 dark:text-white">{v}</dd>
      </div>
    ))}
  </dl>
);

const Actions = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
);

type BtnProps = { href: string; children: React.ReactNode; external?: boolean; onClick?: () => void };

const btn = (primary: boolean) =>
  cn(
    "inline-flex h-10 items-center rounded-xl px-5 text-[13px] font-bold no-underline transition-colors",
    primary
      ? "bg-zinc-900 text-white shadow-md hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
      : "border border-zinc-200 text-zinc-800 hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white",
  );

const Btn = ({ href, children, external, onClick, primary }: BtnProps & { primary: boolean }) =>
  external ? (
    <a href={href} onClick={onClick} className={btn(primary)}>
      {children}
    </a>
  ) : (
    <Link href={href} onClick={onClick} className={btn(primary)}>
      {children}
    </Link>
  );

const Primary = (p: BtnProps) => <Btn {...p} primary />;
const Secondary = (p: BtnProps) => <Btn {...p} primary={false} />;
