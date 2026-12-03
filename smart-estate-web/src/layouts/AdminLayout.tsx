"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, ShieldCheck, FileCheck2, Wallet, MessageCircle, UserRound, LogOut, Sun, Moon, Menu, X, Building2, Wrench } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useChatUnreadTotal } from "@/features/chat/api/chat.api";
import { useTheme } from "@/store/theme.context";
import { usePendingReviewCount } from "@/features/admin/api/admin.api";
import { useOpenMaintenanceReportCount } from "@/features/maintenance/api/maintenance.api";
import { useAdminDepositTodoCount } from "@/features/payments/api/payments.api";
import { NavBadge } from "@/components/common/NavBadge";
import { initials } from "@/features/admin/components/AdminUi";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";

type NavItem = { label: string; href: string; icon: typeof Users; exact?: boolean; badge?: number; badgeHint?: string };

/**
 * Layout quản trị: sidebar trái (nhóm menu, số việc cần xử lý), nội dung bên phải.
 * Cùng bảng màu với khu chủ trọ: nền #F9F8F6, thẻ trắng, đen #121212, nhấn vàng be.
 */
export const AdminLayout = ({ children }: { children: ReactNode }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Số tin chưa đọc trong các hội thoại hỗ trợ (RE.CHAT v1.3)
  const chatUnread = useChatUnreadTotal(user?.id, true);
  const pendingReview = usePendingReviewCount();
  const openMaintenanceReports = useOpenMaintenanceReportCount(!!user);
  const depositTodo = useAdminDepositTodoCount(!!user);

  const groups: { title?: string; items: NavItem[] }[] = [
    { items: [{ label: "Tổng quan", href: "/admin", icon: LayoutDashboard, exact: true }] },
    {
      title: "Tài khoản",
      items: [
        { label: "Quản lý người dùng", href: "/admin/users", icon: Users },
        { label: "Quản lý nhân viên", href: "/admin/staff", icon: ShieldCheck },
        { label: "Tài khoản của tôi", href: "/admin/account", icon: UserRound },
      ],
    },
    {
      title: "Vận hành",
      items: [
        { label: "Quản lý tin đăng", href: "/admin/listings", icon: FileCheck2, badge: pendingReview, badgeHint: "tin chờ duyệt" },
        { label: "Quản lý đặt cọc", href: "/admin/deposits", icon: Wallet, badge: depositTodo, badgeHint: "yêu cầu hoàn / rút tiền chờ xử lý" },
        { label: "Khiếu nại bảo trì", href: "/admin/maintenance", icon: Wrench, badge: openMaintenanceReports, badgeHint: "khiếu nại chưa xử lý" },
        { label: "Tin nhắn", href: "/admin/chat", icon: MessageCircle, badge: chatUnread, badgeHint: "tin nhắn chưa đọc" },
      ],
    },
  ];

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  const current = groups.flatMap((g) => g.items).find((i) => isActive(i.href, i.exact));
  const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const sidebar = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/admin" className="flex items-center gap-3 px-2 pt-2 no-underline" onClick={() => setOpen(false)}>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Building2 className="h-5 w-5" />
        </span>
        <span className="leading-tight">
          <span className="block text-[16px] font-semibold tracking-tight text-foreground">Smart Estate</span>
          <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Quản trị</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto">
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.title && <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{g.title}</p>}
            <div className="space-y-1">
              {g.items.map((item) => {
                const active = isActive(item.href, item.exact);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex h-11 items-center gap-3 rounded-2xl px-3 text-[13.5px] font-medium no-underline transition-colors",
                      active ? "bg-primary text-primary-foreground" : "text-foreground/75 hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    <NavBadge count={item.badge} hint={item.badgeHint} active={active} side="right" />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-1">
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-secondary p-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
            {initials(user?.name)}
          </span>
          <Link href="/admin/account" onClick={() => setOpen(false)} title="Tài khoản của tôi" className="min-w-0 flex-1 no-underline">
            <span className="block truncate text-[13px] font-semibold text-foreground">{user?.name}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{user?.email}</span>
          </Link>
          <button
            type="button"
            title="Đăng xuất"
            onClick={() => {
              logout();
              router.push("/auth/login");
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#86402F] hover:bg-background dark:text-[#E3AE9F] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-background text-foreground lg:flex">
      {/* Sidebar cố định (màn hình lớn) */}
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 border-r border-border/70 bg-card lg:block">{sidebar}</aside>

      {/* Sidebar trượt (màn hình nhỏ) */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-card shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 bg-background/85 px-4 backdrop-blur-xl sm:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-card lg:hidden cursor-pointer"
            aria-label="Mở menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-semibold">{current?.label ?? "Quản trị"}</p>
            <p className="truncate text-[12px] capitalize text-muted-foreground">{today}</p>
          </div>
          <NotificationBell variant="console" />
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-card hover:bg-secondary cursor-pointer"
          >
            {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </header>
        <main className="px-4 pb-10 pt-2 sm:px-8">{children}</main>
      </div>
    </div>
  );
};
