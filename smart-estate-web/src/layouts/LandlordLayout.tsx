"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Moon, Plus, LogOut, UserRound } from "lucide-react";
import { BrandMark } from "@/components/common/BrandMark";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useChatUnreadTotal } from "@/features/chat/api/chat.api";
import { useMyMaintenance } from "@/features/maintenance/api/maintenance.api";
import { useMyDeposits, useMyViewings } from "@/features/rental/api/rental.api";
import { useMyWithdrawals } from "@/features/payments/api/payments.api";
import { NavBadge } from "@/components/common/NavBadge";
import { MaintenanceRestrictionBanner } from "@/features/maintenance/components/MaintenanceRestrictionBanner";
import { useTheme } from "@/store/theme.context";
import { PostListingProvider, usePostListing } from "@/features/landlord/context/PostListingContext";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";

// Các khu quản lý của chủ trọ
const NAV_ITEMS = [
  { label: "Tổng quan", href: "/landlord", exact: true },
  { label: "Sản phẩm", href: "/landlord/rooms" },
  { label: "Quản lý đăng tin", href: "/landlord/listings" },
  { label: "Lịch xem", href: "/landlord/viewings" },
  { label: "Đặt cọc & rút tiền", href: "/landlord/deposits" },
  { label: "Bảo trì", href: "/landlord/maintenance" },
  { label: "Tin nhắn", href: "/landlord/chat" },
];

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const IconButton = ({ children, label, onClick }: { children: ReactNode; label: string; onClick?: () => void }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="w-11 h-11 rounded-full bg-secondary hover:bg-accent text-foreground flex items-center justify-center transition-colors cursor-pointer"
  >
    {children}
  </button>
);

/**
 * Layout chủ trọ: thanh trên cùng (logo · menu dạng viên · công cụ), nội dung toàn chiều rộng.
 * Màu theo token của web người dùng (globals.css): nền #F9F8F6, thẻ trắng, đen #121212.
 */
export const LandlordLayout = ({ children }: { children: ReactNode }) => (
  <PostListingProvider>
    <LandlordShell>{children}</LandlordShell>
  </PostListingProvider>
);

const LandlordShell = ({ children }: { children: ReactNode }) => {
  const { openPostListing } = usePostListing();
  const { user, logout } = useAuth();
  // Số tin chat chưa đọc (RE.CHAT v1.3), hiện ở mục "Tin nhắn"
  const chatUnread = useChatUnreadTotal(user?.id);
  const maintenanceQuery = useMyMaintenance(undefined, !!user);
  const pendingMaintenance = (maintenanceQuery.data ?? []).filter(
    (r) => r.status === "PENDING_LANDLORD" || r.status === "REPORTED",
  ).length;
  // Lịch xem cần trả lời: yêu cầu mới (xác nhận / từ chối) + người thuê xin hủy (xác nhận hủy)
  const viewings = useMyViewings(!!user);
  const pendingViewings = (viewings.data ?? []).filter((v) => v.status === "REQUESTED" || v.status === "CANCEL_REQUESTED").length;
  // Đặt cọc cần thao tác — chỉ đếm việc có nút thật ở trang Đặt cọc & rút tiền (cùng điều kiện với bảng đơn):
  //  · đơn rút được mà chưa có lệnh rút đang chạy (Yêu cầu rút tiền / Rút 30% / Tạo lệnh rút lại)
  //  · tiền admin đã chuyển, chờ bạn xác nhận đã nhận
  // Không đếm theo allowedActions: ACKNOWLEDGE (xác nhận đơn) không còn nút trên web, CONFIRM_MOVE_OUT làm ở trang Sản phẩm
  const deposits = useMyDeposits(!!user);
  const withdrawals = useMyWithdrawals(!!user);
  const activeWithdrawalIds = new Set((withdrawals.data ?? []).filter((w) => w.status !== "FAILED").map((w) => w.depositId));
  const depositTodo =
    (deposits.data ?? []).filter((d) => (d.status === "RELEASED" || d.status === "REFUNDED") && !activeWithdrawalIds.has(d.id)).length +
    (withdrawals.data ?? []).filter((w) => w.status === "COMPLETED" && !w.ownerConfirmedAt).length;
  // Người thuê chờ xác nhận trả phòng → nhắc ở mục Sản phẩm
  const moveOutTodo = (deposits.data ?? []).filter((d) => d.allowedActions.includes("CONFIRM_MOVE_OUT")).length;
  const badges: Record<string, { count: number; hint: string }> = {
    "/landlord/rooms": { count: moveOutTodo, hint: "người thuê chờ bạn xác nhận trả phòng" },
    "/landlord/viewings": { count: pendingViewings, hint: "lịch xem chờ bạn phản hồi" },
    "/landlord/deposits": { count: depositTodo, hint: "việc đặt cọc / rút tiền cần bạn xử lý" },
    "/landlord/maintenance": { count: pendingMaintenance, hint: "yêu cầu bảo trì chờ xử lý" },
    "/landlord/chat": { count: chatUnread, hint: "tin nhắn chưa đọc" },
  };
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      {/* pt: tách header khỏi mép trên trang; pb: tách header khỏi nội dung */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-xl pt-3 lg:pt-5 pb-3">
        {/* Dưới lg: hàng 1 = logo + công cụ, hàng 2 = menu cuộn ngang chiếm cả bề rộng */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:h-16 flex flex-wrap lg:flex-nowrap items-center gap-x-4 gap-y-3">
          {/* Logo */}
          <Link href="/landlord" className="flex items-center gap-3 no-underline shrink-0">
            <BrandMark className="h-10 lg:h-12" />
            <span className="hidden sm:block text-[18px] font-semibold tracking-tight text-foreground">
              Smart Estate
            </span>
          </Link>

          {/* Menu dạng viên */}
          <nav className="order-last lg:order-none w-full lg:w-auto lg:flex-1 flex lg:justify-center min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "shrink-0 px-4 h-10 lg:px-5 lg:h-11 rounded-full flex items-center text-[13.5px] font-medium whitespace-nowrap no-underline transition-colors",
                    isActive(item.href, item.exact)
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground hover:bg-accent",
                  )}
                >
                  {item.label}
                  <NavBadge
                    count={badges[item.href]?.count}
                    hint={badges[item.href]?.hint}
                    active={isActive(item.href, item.exact)}
                    side="bottom"
                    className="ml-1.5"
                  />
                </Link>
              ))}
            </div>
          </nav>

          {/* Công cụ */}
          <div className="ml-auto lg:ml-0 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openPostListing}
              className="flex items-center gap-1.5 px-4 h-11 rounded-full bg-primary text-primary-foreground text-[13px] font-semibold hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> <span className="hidden md:inline">Đăng tin</span>
            </button>
            <div className="flex items-center gap-2">
              <NotificationBell variant="console" />
            </div>
            <IconButton label={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"} onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </IconButton>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Tài khoản"
                className="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[13px] font-bold overflow-hidden cursor-pointer"
              >
                {user?.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : initials(user?.name)}
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 z-20 w-60 rounded-2xl border border-border bg-popover p-2 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="text-[13px] font-semibold text-foreground truncate">{user?.name}</p>
                      <p className="text-[11.5px] text-muted-foreground truncate">{user?.email}</p>
                    </div>
                    <Link
                      href="/landlord/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] text-foreground hover:bg-secondary no-underline"
                    >
                      <UserRound className="w-4 h-4" /> Tài khoản
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        router.push("/auth/login");
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] text-red-600 dark:text-red-400 hover:bg-secondary cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" /> Đăng xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-3 pb-10">
        <MaintenanceRestrictionBanner className="mb-4" />
        {children}
      </main>
    </div>
  );
};
