"use client";

import Link from "next/link";
import { ArrowUpRight, CreditCard } from "lucide-react";
import { TenantViewingsTable } from "@/features/rental/components/TenantViewingsTable";

/** Cột phải trang Tài khoản: lịch hẹn xem nhà (API thật). Đặt cọc + giao dịch nằm ở trang Thanh toán (/payment). */
export const TenantActivity = () => (
  <section className="rounded-xl border border-zinc-200/70 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#151518]">
    <TenantViewingsTable />
    <Link
      href="/payment"
      className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-zinc-50 px-4 py-3 text-[13px] font-semibold text-zinc-700 no-underline transition-colors hover:bg-zinc-100 dark:bg-zinc-800/40 dark:text-zinc-200 dark:hover:bg-zinc-800"
    >
      <span className="flex items-center gap-2">
        <CreditCard className="h-4 w-4 text-zinc-400" /> Đơn đặt cọc và lịch sử giao dịch
      </span>
      <ArrowUpRight className="h-4 w-4 text-zinc-400" />
    </Link>
  </section>
);
