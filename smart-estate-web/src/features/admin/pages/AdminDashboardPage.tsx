"use client";

import Link from "next/link";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ArrowRight, ArrowDownLeft, ArrowUpRight, FileCheck2, Send, Undo2, Wallet, Users, Building2, Hourglass, Handshake } from "lucide-react";
import { buildLedger } from "@/features/payments/lib/ledger";
import { dt, vnd } from "@/features/rental/lib/labels";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useAllUsers, usePublicListingStats, useReviewQueue } from "@/features/admin/api/admin.api";
import { useAdminDeposits } from "@/features/rental/api/rental.api";
import { useAdminRefunds, useAdminWallet, useAdminWithdrawals } from "@/features/payments/api/payments.api";
import { DEPOSIT_STATUS } from "@/features/rental/lib/labels";
import { formatShortVnd, formatVnd } from "@/features/landlord/lib/landlordStats";
import { LiveBadge, panel } from "@/features/admin/components/AdminUi";
import { cn } from "@/lib/utils";

const MONTHS = 6;
/** 6 tháng gần nhất, cũ → mới */
const lastMonths = () => {
  const now = new Date();
  return Array.from({ length: MONTHS }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: `T${d.getMonth() + 1}` };
  });
};
const monthKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

const Card = ({ title, desc, badge, children, className }: { title: string; desc?: string; badge?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={cn(panel, "flex flex-col px-6 py-5", className)}>
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[15px] font-semibold">{title}</p>
        {desc && <p className="mt-0.5 text-[12px] text-muted-foreground">{desc}</p>}
      </div>
      {badge}
    </div>
    <div className="mt-4 flex-1">{children}</div>
  </section>
);

const Kpi = ({ icon: Icon, label, value, sub, dark, live }: { icon: typeof Users; label: string; value: string; sub: string; dark?: boolean; live?: boolean }) => (
  <div className={cn(panel, "px-5 py-4", dark && "bg-primary text-primary-foreground")}>
    <div className="flex items-center justify-between">
      <p className={cn("flex items-center gap-1.5 text-[12px]", dark ? "opacity-70" : "text-muted-foreground")}>
        <Icon className="h-4 w-4" /> {label}
      </p>
      <span className={cn("h-1.5 w-1.5 rounded-full", live ? "bg-[#7FA36F]" : "bg-[#C9A253]")} title={live ? "API thật" : "Dữ liệu mẫu"} />
    </div>
    <p className="mt-3 text-[26px] leading-none tracking-tight tabular-nums">{value}</p>
    <p className={cn("mt-2 text-[11.5px]", dark ? "opacity-60" : "text-muted-foreground")}>{sub}</p>
  </div>
);

const depositConfig = { amount: { label: "Tiền cọc nhận", color: "var(--chart-2)" } } satisfies ChartConfig;
const usersConfig = { tenant: { label: "Khách thuê", color: "var(--chart-1)" }, landlord: { label: "Chủ trọ", color: "var(--chart-2)" } } satisfies ChartConfig;
const roleConfig = {
  TENANT: { label: "Khách thuê", color: "var(--chart-1)" },
  LANDLORD: { label: "Chủ trọ", color: "var(--chart-2)" },
  ADMIN: { label: "Nhân viên", color: "var(--chart-3)" },
} satisfies ChartConfig;
const flowConfig = { in: { label: "Tiền vào", color: "var(--chart-1)" }, out: { label: "Tiền ra", color: "var(--chart-3)" } } satisfies ChartConfig;
const statusConfig = { count: { label: "Số đơn", color: "var(--chart-2)" } } satisfies ChartConfig;
const districtConfig = { count: { label: "Tin công khai", color: "var(--chart-1)" } } satisfies ChartConfig;
const listingConfig = {
  APPROVED: { label: "Đang hiển thị", color: "var(--chart-1)" },
  PENDING_REVIEW: { label: "Chờ duyệt", color: "var(--chart-2)" },
  REJECTED: { label: "Bị từ chối", color: "var(--chart-3)" },
} satisfies ChartConfig;

/** Tổng quan quản trị: người dùng, tin đăng, đặt cọc và ví trung gian (đều là API thật) */
export const AdminDashboardPage = () => {
  const users = useAllUsers();
  const listings = usePublicListingStats();
  const queue = useReviewQueue();
  const depositsQ = useAdminDeposits();
  const refundsQ = useAdminRefunds();
  const withdrawalsQ = useAdminWithdrawals();
  const walletQ = useAdminWallet();
  const deposits = depositsQ.data ?? [];
  const refunds = refundsQ.data ?? [];
  const withdrawals = withdrawalsQ.data ?? [];

  const months = lastMonths();
  const w = {
    depositsReceived: deposits.filter((d) => d.paidAt).reduce((s, d) => s + d.amountVnd, 0),
    balance: walletQ.data?.balanceVnd ?? 0,
    pendingOut: (walletQ.data?.pendingWithdrawalVnd ?? 0) + (walletQ.data?.pendingRefundVnd ?? 0),
  };
  const allUsers = users.data ?? [];
  const ledger = buildLedger(deposits, withdrawals, refunds);
  const byRole = (r: string) => allUsers.filter((u) => u.role === r).length;

  // Tiền cọc theo tháng
  const depositSeries = months.map((m) => {
    const inMonth = deposits.filter((d) => d.paidAt && monthKey(d.paidAt) === m.key);
    return { month: m.label, amount: inMonth.reduce((s, d) => s + d.amountVnd, 0), orders: inMonth.length };
  });
  const thisMonth = depositSeries[MONTHS - 1].amount;
  const prevMonth = depositSeries[MONTHS - 2].amount;
  const depositChange = prevMonth ? Math.round(((thisMonth - prevMonth) / prevMonth) * 100) : null;

  // Dòng tiền ví: vào = cọc đã thanh toán, ra = hoàn cọc + rút tiền đã hoàn tất
  const flowSeries = months.map((m) => ({
    month: m.label,
    in: deposits.filter((d) => d.paidAt && monthKey(d.paidAt) === m.key).reduce((s, d) => s + d.amountVnd, 0),
    out:
      refunds.filter((r) => r.status === "COMPLETED" && r.processedAt && monthKey(r.processedAt) === m.key).reduce((s, r) => s + r.amountVnd, 0) +
      withdrawals.filter((x) => x.status === "COMPLETED" && x.processedAt && monthKey(x.processedAt) === m.key).reduce((s, x) => s + x.amountVnd, 0),
  }));

  // Người dùng mới theo tháng (thật)
  const userSeries = months.map((m) => ({
    month: m.label,
    tenant: allUsers.filter((u) => u.role === "TENANT" && monthKey(u.createdAt) === m.key).length,
    landlord: allUsers.filter((u) => u.role === "LANDLORD" && monthKey(u.createdAt) === m.key).length,
  }));
  const roleData = (["TENANT", "LANDLORD", "ADMIN"] as const).map((r) => ({ role: r, count: byRole(r), fill: `var(--color-${r})` })).filter((d) => d.count > 0);

  // Đơn theo trạng thái
  const statusData = (Object.keys(DEPOSIT_STATUS) as (keyof typeof DEPOSIT_STATUS)[])
    .map((s) => ({ status: DEPOSIT_STATUS[s].label, count: deposits.filter((d) => d.status === s).length }))
    .filter((d) => d.count > 0);

  // Tin đăng
  const qItems = Object.values(queue);
  const pendingReview = qItems.filter((i) => i.listing.approvalStatus === "PENDING_REVIEW").length;
  const rejected = qItems.filter((i) => i.listing.approvalStatus === "REJECTED").length;
  const publicTotal = listings.data?.total ?? 0;
  const listingData = [
    { key: "APPROVED", count: publicTotal, fill: "var(--color-APPROVED)" },
    { key: "PENDING_REVIEW", count: pendingReview, fill: "var(--color-PENDING_REVIEW)" },
    { key: "REJECTED", count: rejected, fill: "var(--color-REJECTED)" },
  ].filter((d) => d.count > 0);
  const districtData = Object.entries(
    (listings.data?.items ?? []).reduce<Record<string, number>>((acc, l) => ({ ...acc, [l.district]: (acc[l.district] ?? 0) + 1 }), {}),
  )
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const todos = [
    { icon: FileCheck2, label: "Tin chờ duyệt", n: pendingReview, href: "/admin/listings" },
    { icon: Handshake, label: "Đơn chờ xác nhận đã nhận tiền", n: deposits.filter((d) => d.allowedActions.includes("HAND_OVER")).length, href: "/admin/deposits" },
    { icon: Undo2, label: "Yêu cầu hoàn tiền", n: refunds.filter((r) => r.status === "PENDING_ADMIN").length, href: "/admin/deposits" },
    { icon: Send, label: "Lệnh rút tiền chờ chuyển", n: withdrawals.filter((x) => x.status === "PENDING").length, href: "/admin/deposits" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-medium leading-none tracking-tight">Tổng quan hệ thống</h1>
          <p className="mt-2 flex items-center gap-3 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7FA36F]" /> API thật
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C9A253]" /> Dữ liệu mẫu (chờ BE)
            </span>
          </p>
        </div>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Wallet} label="Tổng cọc đã nhận" value={depositsQ.isLoading ? "…" : formatShortVnd(w.depositsReceived)} sub={depositChange == null ? "Tháng này" : `${depositChange >= 0 ? "↑" : "↓"} ${Math.abs(depositChange)}% so với tháng trước`} dark live />
        <Kpi icon={Users} label="Tổng người dùng" value={users.isLoading ? "…" : String(allUsers.length)} sub={`${byRole("TENANT")} khách · ${byRole("LANDLORD")} chủ trọ · ${byRole("ADMIN")} nhân viên`} live />
        <Kpi icon={Building2} label="Tin đang hiển thị" value={listings.isLoading ? "…" : String(publicTotal)} sub="Đã duyệt, đang công khai" live />
        <Kpi icon={FileCheck2} label="Tin chờ duyệt" value={String(pendingReview)} sub={`${rejected} tin bị từ chối`} />
        <Kpi icon={Hourglass} label="Số dư ví trung gian" value={walletQ.isLoading ? "…" : formatShortVnd(w.balance)} sub={`Chờ chi ${formatShortVnd(w.pendingOut)}`} live />
      </div>

      {/* Hàng 1 */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Tiền cọc đã nhận theo tháng" desc={`6 tháng gần nhất · tháng này ${formatVnd(thisMonth)}`} badge={<LiveBadge />} className="xl:col-span-2">
          <ChartContainer config={depositConfig} className="aspect-auto h-[260px] w-full">
            <AreaChart data={depositSeries} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="admDep" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={48} tickFormatter={(v) => formatShortVnd(Number(v))} />
              <ChartTooltip content={<ChartTooltipContent valueFormatter={(v) => formatVnd(Number(v))} />} />
              <Area type="monotone" dataKey="amount" stroke="var(--color-amount)" strokeWidth={2} fill="url(#admDep)" />
            </AreaChart>
          </ChartContainer>
        </Card>

        <Card title="Cơ cấu người dùng" desc="Theo vai trò tài khoản" badge={<LiveBadge />}>
          <ChartContainer config={roleConfig} className="mx-auto aspect-square h-[180px]">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="role" valueFormatter={(v) => `${v} tài khoản`} />} />
              <Pie data={roleData} dataKey="count" nameKey="role" innerRadius={56} outerRadius={82} paddingAngle={3} cornerRadius={8} stroke="none">
                {roleData.map((d) => (
                  <Cell key={d.role} fill={d.fill} />
                ))}
              </Pie>
              <text x="50%" y="47%" textAnchor="middle" className="fill-foreground text-[22px]">
                {allUsers.length}
              </text>
              <text x="50%" y="58%" textAnchor="middle" className="fill-muted-foreground text-[11px]">
                tài khoản
              </text>
            </PieChart>
          </ChartContainer>
          <div className="mt-4 space-y-2">
            {roleData.map((d) => (
              <div key={d.role} className="flex items-center gap-2 text-[12.5px]">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: roleConfig[d.role].color }} />
                <span className="flex-1 text-muted-foreground">{roleConfig[d.role].label}</span>
                <span className="font-semibold tabular-nums">{d.count}</span>
                <span className="w-10 text-right text-[11.5px] tabular-nums text-muted-foreground">{allUsers.length ? Math.round((d.count / allUsers.length) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Hàng 2 */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Người dùng mới theo tháng" desc="Khách thuê và chủ trọ đăng ký" badge={<LiveBadge />}>
          <ChartContainer config={usersConfig} className="aspect-auto h-[220px] w-full">
            <BarChart data={userSeries} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} allowDecimals={false} />
              <ChartTooltip cursor={{ fill: "var(--secondary)" }} content={<ChartTooltipContent valueFormatter={(v) => `${v} người`} />} />
              <Bar dataKey="tenant" stackId="u" fill="var(--color-tenant)" radius={[0, 0, 4, 4]} />
              <Bar dataKey="landlord" stackId="u" fill="var(--color-landlord)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Card>

        <Card title="Dòng tiền ví trung gian" desc="Tiền vào (cọc) và tiền ra (hoàn, rút)" badge={<LiveBadge />}>
          <ChartContainer config={flowConfig} className="aspect-auto h-[220px] w-full">
            <BarChart data={flowSeries} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barGap={3}>
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={44} tickFormatter={(v) => formatShortVnd(Number(v))} />
              <ChartTooltip cursor={{ fill: "var(--secondary)" }} content={<ChartTooltipContent valueFormatter={(v) => formatVnd(Number(v))} />} />
              <Bar dataKey="in" fill="var(--color-in)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="out" fill="var(--color-out)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Card>

        <Card title="Đơn đặt cọc theo trạng thái" desc={`${deposits.length} đơn`} badge={<LiveBadge />}>
          <ChartContainer config={statusConfig} className="aspect-auto w-full" style={{ height: statusData.length * 32 + 10 }}>
            <BarChart data={statusData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }} barCategoryGap={7}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis type="category" dataKey="status" tickLine={false} axisLine={false} width={104} tick={{ fontSize: 11.5 }} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel valueFormatter={(v) => `${v} đơn`} />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={6} label={{ position: "right", fontSize: 11, fill: "var(--muted-foreground)" }} />
            </BarChart>
          </ChartContainer>
        </Card>
      </div>

      {/* Hàng 3 */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Tin đăng theo trạng thái duyệt" desc="Đang hiển thị · chờ duyệt · bị từ chối" badge={<LiveBadge />}>
          <div className="flex items-center gap-4">
            <ChartContainer config={listingConfig} className="aspect-square h-[150px] shrink-0">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="key" valueFormatter={(v) => `${v} tin`} />} />
                <Pie data={listingData} dataKey="count" nameKey="key" innerRadius={44} outerRadius={68} paddingAngle={3} cornerRadius={6} stroke="none">
                  {listingData.map((d) => (
                    <Cell key={d.key} fill={d.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="flex-1 space-y-2.5">
              {(["APPROVED", "PENDING_REVIEW", "REJECTED"] as const).map((k) => (
                <div key={k} className="flex items-center gap-2 text-[12.5px]">
                  <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: listingConfig[k].color }} />
                  <span className="flex-1 text-muted-foreground">{listingConfig[k].label}</span>
                  <span className="font-semibold tabular-nums">{k === "APPROVED" ? publicTotal : k === "PENDING_REVIEW" ? pendingReview : rejected}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Tin công khai theo quận" desc="Khu vực có nhiều tin nhất" badge={<LiveBadge />}>
          <ChartContainer config={districtConfig} className="aspect-auto w-full" style={{ height: Math.max(districtData.length, 1) * 30 + 10 }}>
            <BarChart data={districtData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }} barCategoryGap={6}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis type="category" dataKey="district" tickLine={false} axisLine={false} width={96} tick={{ fontSize: 11.5 }} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel valueFormatter={(v) => `${v} tin`} />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={6} label={{ position: "right", fontSize: 11, fill: "var(--muted-foreground)" }} />
            </BarChart>
          </ChartContainer>
        </Card>

        <Card title="Việc cần xử lý" desc="Bấm để đi tới trang xử lý">
          <div className="space-y-2">
            {todos.map((t) => (
              <Link key={t.label} href={t.href} className="group flex items-center gap-3 rounded-2xl bg-background px-3.5 py-3 no-underline hover:bg-secondary">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-card">
                  <t.icon className="h-4 w-4" />
                </span>
                <span className="flex-1 text-[13px] text-foreground">{t.label}</span>
                <span className={cn("min-w-7 rounded-full px-2 text-center text-[12px] font-semibold tabular-nums", t.n ? "bg-[#C9A253] text-[#121212]" : "bg-secondary text-muted-foreground")}>
                  {t.n}
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Tiền vào / ra của ví trung gian */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Tiền vào · tiền ra" desc="Toàn bộ thời gian" badge={<LiveBadge />}>
          <div className="space-y-2.5">
            {[
              { icon: ArrowDownLeft, label: "Tiền vào (cọc qua payOS)", value: ledger.totalIn, sign: "+" },
              { icon: ArrowUpRight, label: "Tiền ra (chuyển chủ trọ + hoàn)", value: ledger.totalOut, sign: "−" },
              { icon: Wallet, label: "Số dư ví trung gian", value: w.balance, sign: "" },
              { icon: Hourglass, label: "Chờ chuyển (rút + hoàn)", value: w.pendingOut, sign: "" },
            ].map((r) => (
              <div key={r.label} className="flex items-center gap-3 rounded-2xl bg-background px-3.5 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-card">
                  <r.icon className="h-4 w-4" />
                </span>
                <span className="flex-1 text-[13px]">{r.label}</span>
                <span className="text-[14px] font-semibold tabular-nums">
                  {r.sign}
                  {formatVnd(r.value)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Giao dịch ví gần đây"
          desc="Tiền cọc vào, tiền chuyển cho chủ trọ và hoàn cho người thuê"
          badge={
            <Link href="/admin/deposits" className="text-[12px] font-medium text-muted-foreground hover:text-foreground">
              Xem tất cả →
            </Link>
          }
          className="xl:col-span-2"
        >
          {ledger.rows.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted-foreground">Chưa có giao dịch nào.</p>
          ) : (
            <ul className="divide-y divide-border">
              {ledger.rows.slice(0, 6).map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      r.sign > 0 ? "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]" : "bg-secondary",
                    )}
                  >
                    {r.sign > 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{r.label}</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {r.title} · {dt(r.at)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn("text-[13.5px] font-semibold tabular-nums", r.sign > 0 && "text-[#3E5638] dark:text-[#B7CCAD]")}>
                      {r.sign > 0 ? "+" : "−"}
                      {vnd(r.amount)}
                    </p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">Số dư {vnd(r.balance)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
