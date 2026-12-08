"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { useState } from "react";
import Link from "next/link";
import { CreditCard, History, Wallet, Undo2, LockKeyhole } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authHref } from "@/features/auth/context/AuthPromptContext";
import { useMyDeposits } from "@/features/rental/api/rental.api";
import { DepositTable, TransactionTable } from "@/features/rental/components/PaymentTable";
import { cn } from "@/lib/utils";

type PaymentTab = "deposits" | "refunds" | "history";

const TAB_DESC: Record<PaymentTab, string> = {
  deposits: "Giữ chỗ 10 phút · thanh toán qua payOS · trong 48 giờ sau khi thanh toán bạn có thể yêu cầu hoàn 70%",
  refunds: "Các yêu cầu hoàn bạn đã gửi · admin xác nhận rồi chuyển khoản 70% tiền cọc về Tài khoản nhận tiền của bạn",
  history: "Các khoản tiền bạn đã trả hoặc nhận liên quan tới đơn đặt cọc",
};

/**
 * Trang Thanh toán của người dùng (/payment) — API thật:
 * Đặt cọc + Hoàn tiền (GET /deposits/mine, tách theo trạng thái) · Lịch sử giao dịch (GET /payments/transactions/mine).
 */
export const PaymentPage = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<PaymentTab>("deposits");
  const deposits = useMyDeposits(!!user);

  if (!user) {
    return (
      <div className="w-full pb-16 space-y-5">
        <Header />
        <div className="bg-white dark:bg-[#151518] rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 py-16 px-6 text-center">
          <span className="mx-auto w-14 h-14 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center shadow-lg">
            <LockKeyhole className="w-6 h-6" />
          </span>
          <p className="mt-4 text-[16px] font-extrabold text-zinc-900 dark:text-white">Đăng nhập để xem đơn đặt cọc và giao dịch</p>
          <Link
            href={authHref("login", "/payment")}
            className="mt-5 inline-flex items-center px-5 h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13px] font-bold no-underline shadow-md"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  const role = user.role === "landlord" ? "landlord" : "tenant";
  const all = deposits.data ?? [];
  const refundCount = all.filter((d) => d.status === "REFUND_REQUESTED" || d.status === "REFUNDED").length;
  const depositCount = all.length - refundCount;

  const tabs: { key: PaymentTab; label: string; icon: typeof Wallet; count?: number }[] = [
    { key: "deposits", label: "Đặt cọc", icon: Wallet, count: depositCount },
    { key: "refunds", label: "Hoàn tiền", icon: Undo2, count: refundCount },
    { key: "history", label: "Lịch sử giao dịch", icon: History },
  ];

  return (
    <div className="w-full pb-16 space-y-5">
      <Header />

      <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60 w-fit max-w-full overflow-x-auto [&::-webkit-scrollbar]:hidden gap-1">
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[12.5px] font-bold transition-all cursor-pointer",
              tab === key
                ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200",
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {count != null && count > 0 && (
              <span className="min-w-5 rounded-full bg-zinc-200 dark:bg-zinc-700 px-1.5 text-[10.5px] tabular-nums">{count}</span>
            )}
          </button>
        ))}
      </div>

        <RefreshButton />
      </div>

      <section className="bg-white dark:bg-[#151518] rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs p-4 sm:p-5">
        <p className="mb-4 text-[12.5px] text-zinc-500 dark:text-zinc-400">{TAB_DESC[tab]}</p>
        {tab === "deposits" && <DepositTable key="deposit" mode="deposit" role={role} />}
        {tab === "refunds" && <DepositTable key="refund" mode="refund" role={role} />}
        {tab === "history" && <TransactionTable role={role} />}
      </section>
    </div>
  );
};

const Header = () => (
  <div>
    <h1 className="text-[20px] font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
      <CreditCard className="w-5 h-5 text-zinc-500" />
      Thanh toán
    </h1>
    <p className="text-[13px] text-zinc-400 mt-0.5">Quản lý đơn đặt cọc, yêu cầu hoàn tiền và lịch sử giao dịch của bạn</p>
  </div>
);
