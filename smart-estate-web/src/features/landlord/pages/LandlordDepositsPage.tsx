"use client";

import { RefreshButton } from "@/components/common/RefreshButton";
import { useState } from "react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useMyDeposits } from "@/features/rental/api/rental.api";
import { useMyWithdrawals } from "@/features/payments/api/payments.api";
import { DepositTable } from "@/features/rental/components/PaymentTable";
import { TransactionsList } from "@/features/rental/components/TransactionsList";
import { BankAccountSection } from "@/features/user/components/BankAccountSection";
import { vnd } from "@/features/rental/lib/labels";
import { landlordMoney } from "@/features/landlord/lib/landlordMoney";
import { cn } from "@/lib/utils";

type Tab = "deposits" | "transactions";

/**
 * Chủ trọ: đơn đặt cọc của các tin (đơn hiện ngay khi admin xác nhận đã nhận tiền, rút tiền khi đã giải ngân),
 * lịch sử giao dịch và tài khoản nhận tiền.
 */
export const LandlordDepositsPage = () => {
  const { user } = useAuth();
  const deposits = useMyDeposits();
  const withdrawals = useMyWithdrawals();
  const [tab, setTab] = useState<Tab>("deposits");

  const list = deposits.data ?? [];
  const ws = withdrawals.data ?? [];
  const m = landlordMoney(list, ws);

  const stats = [
    { label: "Chờ giải ngân", value: m.holding, hint: "Người thuê đã cọc, chờ họ nhận phòng hoặc hết 3 ngày" },
    { label: "Có thể rút", value: m.ready, hint: "Đã giải ngân, chưa tạo lệnh rút" },
    { label: "Đang chờ admin chuyển", value: m.pendingOut + m.awaitingConfirm, hint: m.awaitingConfirm ? `Trong đó ${vnd(m.awaitingConfirm)} admin đã chuyển — xem bill và xác nhận` : "Lệnh rút đã tạo" },
    { label: "Đã nhận về tài khoản", value: m.received, hint: "Bạn đã xác nhận nhận được tiền" },
  ];

  return (
    <div className="space-y-5">
      <div className="relative pr-28">
        <RefreshButton className="absolute right-0 top-0" />
        <h1 className="text-[28px] font-medium tracking-tight leading-none">Đặt cọc & rút tiền</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Người thuê cọc qua payOS → admin xác nhận đã nhận tiền → chờ giải ngân (người thuê nhận phòng hoặc sau 3 ngày) → bạn
          yêu cầu rút tiền, admin chuyển khoản về tài khoản ngân hàng bạn đã khai.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[24px] bg-card p-5">
            <p className="text-[12px] text-muted-foreground">{s.label}</p>
            <p className="mt-1.5 text-[22px] font-medium tabular-nums">{vnd(s.value)}</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 rounded-[24px] bg-card p-4 sm:p-5">
          <div className="mb-4 flex gap-2">
            {(
              [
                { key: "deposits", label: `Đơn đặt cọc (${list.length})` },
                { key: "transactions", label: "Lịch sử giao dịch" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "h-10 rounded-full px-4 text-[13px] font-medium transition-colors cursor-pointer",
                  tab === t.key ? "bg-primary text-primary-foreground" : "bg-background hover:bg-secondary",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tab === "deposits" ? <DepositTable mode="all" role="landlord" /> : <TransactionsList />}
        </div>

        <div id="bank-account" className="lg:sticky lg:top-4 scroll-mt-24">
          <BankAccountSection userName={user?.name ?? ""} />
        </div>
      </div>
    </div>
  );
};
