import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BrandMark } from "@/components/common/BrandMark";
import { useLastListUrl } from "@/features/properties/lib/listReturn";
import { hasDepositPageAction, useMyDeposits } from "@/features/rental/api/rental.api";
import {
  Bell,
  Home,
  ShoppingBag,
  KeyRound,
  GraduationCap,
  Heart,
  MessageCircle,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  User,
  CreditCard,
  LayoutList,
  LayoutGrid,
  GitCompare,
  LockKeyhole,
  LogIn,
  Menu,
  X,
} from "lucide-react";
import { useTheme } from "@/store/theme.context";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useChatUnreadTotal } from "@/features/chat/api/chat.api";
import { authHref, useRequireAuth } from "@/features/auth/context/AuthPromptContext";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import type { UserRole } from "@/features/auth/types/auth.types";
import { cn } from "@/lib/utils";
import { useNotifications, useNotificationSocket, type AppNotification } from "@/features/notifications/api/notifications.api";
import { toast } from "@/lib/toast";
import { useRefreshListingsOnDepositChange } from "@/features/deposits/lib/refreshListings";

const ACCOUNT_HREF: Record<UserRole, string> = {
  user: "/account",
  landlord: "/landlord",
  admin: "/admin",
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

interface AppSidebarProps {
  onToggleCollapse?: (collapsed: boolean) => void;
}

const onNewNotification = (n: AppNotification) => toast.info(n.title, { description: n.body });

export const AppSidebar = ({ onToggleCollapse }: AppSidebarProps) => {
  const [collapsedPref, setCollapsed] = useState(false);
  // Điện thoại (< md): sidebar ẩn, mở dạng ngăn kéo từ thanh trên cùng; khi mở luôn hiện đủ nhãn
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = collapsedPref && !mobileOpen;
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  // Số đơn cọc cần thao tác (thanh toán tiếp, nhận phòng, yêu cầu hoàn) — admin không có API này
  const myDeposits = useMyDeposits(!!user && user.role !== "admin");
  useRefreshListingsOnDepositChange(user?.role === "user" ? myDeposits.data : undefined);
  const depositTodo = (myDeposits.data ?? []).filter((d) => hasDepositPageAction(d) || d.status === "PENDING_PAYMENT").length;
  const { openAuthPrompt } = useRequireAuth();
  // Số tin chat chưa đọc thật (RE.CHAT v1.3), hiện ở mục "Tin nhắn hỗ trợ"
  const chatUnread = useChatUnreadTotal(user?.id);
  // Thông báo thật: số chưa đọc trên mục sidebar; tin mới đến qua WebSocket → toast
  const notifications = useNotifications(!!user);
  const notifUnread = (notifications.data ?? []).filter((n) => !n.readAt).length;
  useNotificationSocket(!!user, onNewNotification);
  const currentSearch = useSearchParams().toString();
  const currentPath = `${pathname}${currentSearch ? `?${currentSearch}` : ""}`;

  const handleToggle = () => {
    const next = !collapsedPref;
    setCollapsed(next);
    onToggleCollapse?.(next);
  };

  // Ở trang chi tiết BĐS → coi như đang ở trang danh sách vừa xem (để mục "Mua BĐS"/"Thuê BĐS" vẫn sáng)
  const lastListUrl = useLastListUrl();
  const onPropertyDetail = /^\/properties\/[^/]+$/.test(pathname) && pathname !== "/properties/compare";
  const [navPath, navSearch] =
    onPropertyDetail && lastListUrl
      ? [lastListUrl.split("?")[0], lastListUrl.split("?")[1] ?? ""]
      : [pathname, currentSearch];
  /**
   * Strictly compare path and search parameters so that:
   * /properties?type=rent doesn't trigger when /properties?category=student_room&type=rent is active!
   */
  const isActive = (href: string) => {
    const [targetPath, targetQuery] = href.split("?");
    if (navPath !== targetPath) return false;

    if (!targetQuery) {
      return !navSearch;
    }

    const currentParams = new URLSearchParams(navSearch);
    const targetParams = new URLSearchParams(targetQuery);

    let isMatch = true;
    targetParams.forEach((value, key) => {
      if (currentParams.get(key) !== value) {
        isMatch = false;
      }
    });

    if (!isMatch) return false;

    if (!targetParams.has("category") && currentParams.has("category")) {
      return false;
    }

    return true;
  };

  const NAV_ITEMS = [
    { label: "Trang chủ", href: "/home", icon: Home },
    { label: "Tất cả BĐS", href: "/properties", icon: LayoutGrid },
    { label: "Mua BĐS", href: "/properties?type=buy", icon: ShoppingBag },
    { label: "Thuê BĐS", href: "/properties?type=rent", icon: KeyRound },
    { label: "Trọ Sinh Viên", href: "/properties?category=student_room&type=rent", icon: GraduationCap },
    { label: "So sánh BĐS", href: "/properties/compare", icon: GitCompare },
  ];

  const USER_ITEMS = [
    { label: "Quản lý BĐS", href: "/my-properties", icon: LayoutList },
    {
      label: "BĐS đã lưu",
      href: "/favorites",
      icon: Heart,
      badge: user && favoriteIds.length > 0 ? String(favoriteIds.length) : undefined,
    },
    { label: "Thông báo", href: "/notifications", icon: Bell, badge: notifUnread > 0 ? (notifUnread > 9 ? "9+" : String(notifUnread)) : undefined },
    { label: "Tin nhắn hỗ trợ", href: "/messages", icon: MessageCircle, badge: chatUnread > 0 ? String(chatUnread) : undefined },
    { label: "Thanh toán", href: "/payment", icon: CreditCard, badge: depositTodo > 0 ? String(depositTodo) : undefined },
  ];

  // Khách bấm mục Cá nhân → modal mời đăng nhập (đăng nhập xong tới đúng mục đó)
  const renderLockedItem = (item: { label: string; href: string; icon: React.ComponentType<{ className?: string }> }) => {
    const Icon = item.icon;
    return (
      <button
        key={item.href}
        type="button"
        onClick={() => openAuthPrompt({ reason: "personal", title: `Đăng nhập để dùng ${item.label}`, next: item.href })}
        title={collapsed ? `${item.label} (cần đăng nhập)` : undefined}
        data-tooltip-side="right"
        className={cn(
          "group relative flex items-center gap-3 px-2.5 py-2 rounded-xl text-[12.5px] font-semibold transition-all duration-200 whitespace-nowrap text-left cursor-pointer",
          "text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60",
          collapsed && "justify-center px-0"
        )}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {!collapsed && (
          <>
            <span className="truncate flex-1">{item.label}</span>
            <LockKeyhole className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100" />
          </>
        )}
      </button>
    );
  };

  const renderNavLink = (item: { label: string; href: string; icon: React.ComponentType<{ className?: string }>; badge?: string }) => {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={collapsed ? (item.badge ? `${item.label} · ${item.badge}` : item.label) : undefined}
        data-tooltip-side="right"
        className={cn(
          "group relative flex items-center gap-3 px-2.5 py-2 rounded-xl text-[12.5px] font-semibold transition-all duration-200 whitespace-nowrap",
          collapsed && "justify-center px-0",
          active
            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm font-bold"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
        )}
      >
        <Icon className={cn("w-4 h-4 shrink-0 transition-transform group-hover:scale-110", active && "scale-105")} />

        {!collapsed && (
          <span className="truncate flex-1">{item.label}</span>
        )}

        {!collapsed && item.badge && (
          <span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[10px] font-bold flex items-center justify-center shrink-0">
            {item.badge}
          </span>
        )}

        {/* Thu gọn: chấm báo có số cần xem (số cụ thể nằm trong tooltip) */}
        {collapsed && item.badge && (
          <span className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-[#C9A253] ring-2 ring-white dark:ring-[#0c0c0e]" />
        )}
      </Link>
    );
  };

  return (
    <>
    {/* ── Thanh trên cùng cho điện thoại ── */}
    <div className="lg:hidden fixed inset-x-0 top-0 z-40 h-14 px-3 flex items-center gap-2 bg-white/90 dark:bg-[#0c0c0e]/90 backdrop-blur-2xl border-b border-zinc-200/80 dark:border-zinc-800/80">
      <button
        onClick={() => setMobileOpen(true)}
        className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        aria-label="Mở menu"
      >
        <Menu className="w-5 h-5" />
      </button>
      <Link href="/home" className="flex items-center gap-2 min-w-0">
        <BrandMark className="h-8" />
        <span className="font-extrabold text-[15px] tracking-tight text-zinc-900 dark:text-white truncate">
          Smart<span className="font-light text-zinc-500">Estate</span>
        </span>
      </Link>
      <button
        onClick={toggleTheme}
        className="ml-auto w-10 h-10 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        aria-label={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    </div>

    {/* Nền mờ khi ngăn kéo đang mở (điện thoại) */}
    {mobileOpen && (
      <div className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} aria-hidden />
    )}

    <aside
      // Bấm một liên kết trong ngăn kéo → đóng ngăn kéo
      onClick={(e) => {
        if (mobileOpen && (e.target as HTMLElement).closest("a")) setMobileOpen(false);
      }}
      className={cn(
        "fixed left-3 top-3 bottom-3 z-50 flex flex-col p-3 transition-all duration-300 ease-in-out",
        mobileOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-[calc(100%+1rem)]",
        "bg-white/90 dark:bg-[#0c0c0e]/90 backdrop-blur-2xl border border-zinc-200/80 dark:border-zinc-800/80 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]",
        "rounded-3xl",
        collapsed ? "w-[64px]" : "w-[240px] max-w-[calc(100vw-1.5rem)]"
      )}
    >
      {/* Nút đóng ngăn kéo (điện thoại) */}
      <button
        onClick={() => setMobileOpen(false)}
        className="lg:hidden absolute top-4 right-3 w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        aria-label="Đóng menu"
      >
        <X className="w-4 h-4" />
      </button>
      {/* ── Brand ── */}
      <div className={cn("flex items-center px-1 pt-1 pb-3", collapsed && "justify-center")}>
        <Link
          href="/home"
          className={cn("flex items-center gap-2.5 group focus:outline-none", collapsed ? "justify-center" : "w-full")}
        >
          <BrandMark className="h-11 group-hover:scale-105 transition-transform duration-200" />
          {!collapsed && (
            <div className="flex flex-col leading-none whitespace-nowrap overflow-hidden">
              <span className="font-extrabold text-[16px] tracking-tight text-zinc-900 dark:text-white">
                Smart<span className="font-light text-zinc-500">Estate</span>
              </span>
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mt-0.5">
                BĐS Thông Minh
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* ── Navigation (Khám phá) ── */}
      <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
        {!collapsed && (
          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest px-2.5 pb-1">Khám phá</span>
        )}
        <nav className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => renderNavLink(item))}
        </nav>

        {/* ── User Section ── */}
        <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-col gap-0.5">
          {!collapsed && (
            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest px-2.5 pb-1">Cá nhân</span>
          )}
          {USER_ITEMS.map((item) => (user ? renderNavLink(item) : renderLockedItem(item)))}
        </div>
      </div>

      {/* ── Bottom Controls ── */}
      <div className="flex flex-col gap-1 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={collapsed ? (theme === "dark" ? "Giao diện sáng" : "Giao diện tối") : undefined}
          data-tooltip-side="right"
          className={cn(
            "w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[12.5px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all whitespace-nowrap",
            collapsed && "justify-center px-0"
          )}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-zinc-200 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-700 shrink-0" />
          )}
          {!collapsed && <span className="truncate text-[12px]">{theme === "dark" ? "Giao diện Sáng" : "Giao diện Tối"}</span>}
        </button>

        {user ? (
          /* Đã đăng nhập → trang tài khoản theo vai trò */
          <Link
            href={ACCOUNT_HREF[user.role]}
            title={collapsed ? user.name : undefined}
            data-tooltip-side="right"
            className={cn(
              "flex items-center gap-2.5 px-1.5 py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all whitespace-nowrap",
              collapsed && "justify-center px-0"
            )}
          >
            <div className="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center shrink-0 text-[11px] font-extrabold">
              {initials(user.name) || <User className="w-3.5 h-3.5" />}
            </div>
            {!collapsed && (
              <div className="flex flex-col truncate">
                <span className="text-[12px] font-bold text-zinc-900 dark:text-white leading-tight truncate">{user.name}</span>
                <span className="text-[10px] text-zinc-400 truncate">{user.email}</span>
              </div>
            )}
          </Link>
        ) : collapsed ? (
          /* Khách, sidebar thu gọn: một nút đăng nhập */
          <Link
            href={authHref("login", currentPath)}
            title="Đăng nhập / Đăng ký"
            data-tooltip-side="right"
            className="flex items-center justify-center py-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
          >
            <div className="w-8 h-8 rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-600 flex items-center justify-center">
              <LogIn className="w-3.5 h-3.5 text-zinc-500" />
            </div>
          </Link>
        ) : (
          /* Khách: thẻ mời đăng nhập */
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 p-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-600 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[12px] font-bold text-zinc-900 dark:text-white leading-tight">Khách</span>
                <span className="text-[10px] text-zinc-400 truncate">Đăng nhập để lưu, chat, đặt lịch</span>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <Link
                href={authHref("login", currentPath)}
                className="h-8 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11.5px] font-bold flex items-center justify-center no-underline hover:opacity-90 transition-opacity"
              >
                Đăng nhập
              </Link>
              <Link
                href={authHref("register", currentPath)}
                className="h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px] font-bold text-zinc-800 dark:text-zinc-100 flex items-center justify-center no-underline hover:border-zinc-900 dark:hover:border-white transition-colors"
              >
                Đăng ký
              </Link>
            </div>
          </div>
        )}

        {/* Collapse Toggle */}
        <button
          onClick={handleToggle}
          className={cn(
            "hidden lg:flex w-full py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 items-center justify-center gap-2 font-bold text-[11px] transition-all whitespace-nowrap",
            collapsed && "px-0"
          )}
          title={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          data-tooltip-side="right"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">Thu gọn</span>
            </>
          )}
        </button>
      </div>
    </aside>
    </>
  );
};
