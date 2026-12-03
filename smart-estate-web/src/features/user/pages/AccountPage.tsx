"use client";

import { useConfirmDialog } from "@/components/common/useConfirmDialog";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Pencil,
  Mail,
  Phone,
  CalendarCheck,
  CalendarDays,
  Heart,
  LifeBuoy,
  FileText,
  Power,
  X,
  UserRound,
  LockKeyhole,
} from "lucide-react";
import { authHref, useRequireAuth } from "@/features/auth/context/AuthPromptContext";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useFavorites } from "@/features/favorites/context/FavoritesContext";
import { EditProfileDialog } from "@/features/user/components/EditProfileDialog";
import { BankAccountSection } from "@/features/user/components/BankAccountSection";
import { TenantActivity } from "@/features/rental/components/TenantActivity";
import { useMyViewings } from "@/features/rental/api/rental.api";

/** Ảnh nền trang trí nút Đăng xuất (ảnh tĩnh, không phải dữ liệu tin) */
const LOGOUT_BG = "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80";

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

const monthsSince = (iso: string) => {
  const from = new Date(iso);
  const now = new Date();
  return Math.max(0, (now.getFullYear() - from.getFullYear()) * 12 + now.getMonth() - from.getMonth());
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("");


// ─── Nội dung văn bản cho ngăn kéo Hỗ trợ / Điều khoản ───────────────────────
type DrawerKind = "support" | "terms";

const DRAWER_CONTENT: Record<DrawerKind, { title: string; desc: string; sections: { heading: string; body: string }[] }> = {
  support: {
    title: "Trung tâm hỗ trợ",
    desc: "Câu hỏi thường gặp và cách liên hệ với Smart Estate",
    sections: [
      {
        heading: "Làm sao để đặt lịch xem nhà?",
        body: "Mở trang chi tiết bất động sản bạn quan tâm, bấm “Đặt lịch hẹn”, chọn ngày giờ phù hợp. Lịch hẹn sẽ xuất hiện trong mục Lịch hẹn ở trang Tài khoản.",
      },
      {
        heading: "Tôi muốn đổi hoặc hủy lịch hẹn",
        body: "Trong danh sách lịch hẹn, mở lịch có trạng thái “Đã đặt lịch” và bấm “Hủy lịch hẹn”. Để đổi giờ, bạn hủy lịch cũ rồi đặt lịch mới tại trang chi tiết bất động sản.",
      },
      {
        heading: "Thông tin liên hệ của tôi được dùng thế nào?",
        body: "Số điện thoại và email chỉ được gửi cho chủ nhà / môi giới của bất động sản bạn đặt lịch, để họ xác nhận và liên hệ trước buổi xem nhà.",
      },
      {
        heading: "Liên hệ hỗ trợ",
        body: "Email: support@smartestate.vn · Thời gian phản hồi: 8:00 – 21:00 các ngày trong tuần.",
      },
    ],
  },
  terms: {
    title: "Điều khoản dịch vụ",
    desc: "Áp dụng cho tài khoản Người dùng trên Smart Estate",
    sections: [
      {
        heading: "1. Tài khoản",
        body: "Bạn chịu trách nhiệm về tính chính xác của thông tin cá nhân và bảo mật mật khẩu. Mỗi người chỉ nên sử dụng một tài khoản Người dùng.",
      },
      {
        heading: "2. Đặt lịch xem nhà",
        body: "Lịch hẹn là cam kết giữa bạn và chủ nhà / môi giới. Vui lòng hủy trước ít nhất 2 giờ nếu không thể đến để tránh ảnh hưởng tới người khác.",
      },
      {
        heading: "3. Nội dung tin đăng",
        body: "Smart Estate kiểm duyệt tin đăng nhưng không đảm bảo tuyệt đối về giá, pháp lý hay hiện trạng. Bạn nên kiểm tra kỹ giấy tờ trước khi giao dịch.",
      },
      {
        heading: "4. Quyền riêng tư",
        body: "Dữ liệu của bạn được xử lý theo chính sách bảo mật của Smart Estate và chỉ chia sẻ cho bên liên quan khi bạn chủ động đặt lịch hoặc liên hệ.",
      },
      {
        heading: "5. Thay đổi điều khoản",
        body: "Điều khoản có thể được cập nhật. Phiên bản mới có hiệu lực kể từ khi được đăng trên trang này.",
      },
    ],
  },
};

// Ngăn kéo bên phải + nền mờ
const InfoDrawer = ({ kind, onClose }: { kind: DrawerKind | null; onClose: () => void }) => {
  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [kind, onClose]);

  if (!kind) return null;
  const content = DRAWER_CONTENT[kind];

  return (
    <div className="fixed inset-0 z-100">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in-0 duration-200" onClick={onClose} />
      <aside className="absolute right-3 top-3 bottom-3 w-[calc(100%-24px)] max-w-md flex flex-col bg-white dark:bg-[#151518] rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-start justify-between gap-3 px-6 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h3 className="text-[17px] font-extrabold text-zinc-900 dark:text-white">{content.title}</h3>
            <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">{content.desc}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {content.sections.map((s) => (
            <section key={s.heading}>
              <h4 className="text-[14px] font-bold text-zinc-900 dark:text-white">{s.heading}</h4>
              <p className="mt-1 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">{s.body}</p>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
};

// Ô lối tắt 2x2 ở cột trái (bo góc vừa phải, số không sát mép)
const QuickTile = ({
  icon: Icon,
  label,
  value,
  onClick,
  href,
  active,
}: {
  icon: React.ElementType;
  label: string;
  value?: number;
  onClick?: () => void;
  href?: string;
  active?: boolean;
}) => {
  const cls = `relative flex flex-col items-center justify-center gap-2 h-24 px-2 rounded-xl border text-center no-underline transition-all cursor-pointer ${
    active
      ? "bg-zinc-900 border-zinc-900 text-white dark:bg-white dark:border-white dark:text-zinc-900"
      : "bg-white dark:bg-zinc-900/40 border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 hover:-translate-y-0.5"
  }`;
  const inner = (
    <>
      {value !== undefined && (
        <span
          className={`absolute top-2.5 right-2.5 min-w-6 h-5 px-1.5 rounded-md text-[11px] font-bold flex items-center justify-center tabular-nums ${
            active ? "bg-white/15 dark:bg-zinc-900/10" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
          }`}
        >
          {value}
        </span>
      )}
      <Icon className="w-5 h-5" />
      <span className="text-[12px] font-semibold leading-tight">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
};

// ─── Trạng thái khách// ─── Trạng thái khách: giữ bố cục trang, nội dung cá nhân bị khóa ────────────
const GuestAccountView = ({ onOpenDrawer }: { onOpenDrawer: (kind: DrawerKind) => void }) => {
  const { openAuthPrompt } = useRequireAuth();

  return (
    <div className="max-w-[1400px] mx-auto w-full py-4 space-y-6">
      <div>
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white">Tài khoản</h1>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Đăng nhập để quản lý thông tin cá nhân và lịch hẹn xem nhà của bạn
        </p>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
        <aside className="space-y-4 lg:sticky lg:top-4">
          <div className="p-5 rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="w-14 h-14 rounded-full border-2 border-dashed border-zinc-300 dark:border-zinc-600 flex items-center justify-center text-zinc-400">
                <UserRound className="w-6 h-6" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[16px] font-extrabold text-zinc-900 dark:text-white">Xin chào, Khách</p>
                <p className="text-[12.5px] text-zinc-400">Bạn chưa đăng nhập</p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <Link
                href={authHref("login", "/account")}
                className="h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13.5px] font-bold flex items-center justify-center no-underline shadow-md hover:-translate-y-px transition-transform"
              >
                Đăng nhập
              </Link>
              <Link
                href={authHref("register", "/account")}
                className="h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-[13.5px] font-bold text-zinc-800 dark:text-zinc-100 flex items-center justify-center no-underline hover:border-zinc-900 dark:hover:border-white transition-colors"
              >
                Tạo tài khoản mới
              </Link>
            </div>

            {/* Thông tin cá nhân: khóa */}
            <ul className="mt-5 space-y-3 text-[13px]">
              {[
                { icon: Mail, label: "Email" },
                { icon: Phone, label: "Điện thoại" },
                { icon: CalendarCheck, label: "Ngày tham gia" },
              ].map((row) => (
                <li key={row.label} className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-md bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    <row.icon className="w-3.5 h-3.5 text-zinc-400" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-zinc-400">{row.label}</p>
                    <span className="mt-1 block h-2.5 w-28 rounded-full bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                  <LockKeyhole className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600" />
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <QuickTile
                icon={CalendarDays}
                label="Lịch hẹn"
                onClick={() => openAuthPrompt({ reason: "viewing", title: "Đăng nhập để xem lịch hẹn" })}
              />
              <QuickTile icon={Heart} label="BĐS đã lưu" onClick={() => openAuthPrompt({ reason: "favorite", next: "/favorites" })} />
              <QuickTile icon={LifeBuoy} label="Hỗ trợ" onClick={() => onOpenDrawer("support")} />
              <QuickTile icon={FileText} label="Điều khoản dịch vụ" onClick={() => onOpenDrawer("terms")} />
            </div>
          </div>
        </aside>

        {/* Lịch hẹn: bản xem trước làm mờ + lời mời đăng nhập */}
        <section className="relative overflow-hidden p-5 rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs">
          <h2 className="text-[1.15rem] font-extrabold text-zinc-900 dark:text-white mb-4">Lịch hẹn xem nhà</h2>

          <div aria-hidden className="space-y-0 blur-[3px] select-none pointer-events-none opacity-70">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="grid grid-cols-[110px_80px_1fr_140px] gap-4 items-center px-1 py-4 border-b border-zinc-100 dark:border-zinc-800">
                <span className="h-3 w-20 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                <span className="h-3 w-12 rounded-full bg-zinc-100 dark:bg-zinc-800" />
                <span className="space-y-1.5">
                  <span className="block h-3 w-3/4 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                  <span className="block h-2.5 w-1/3 rounded-full bg-zinc-100 dark:bg-zinc-800" />
                </span>
                <span className="h-6 w-24 rounded-md bg-zinc-100 dark:bg-zinc-800" />
              </div>
            ))}
          </div>

          <div className="absolute inset-0 top-14 flex items-center justify-center bg-linear-to-b from-white/40 via-white/80 to-white dark:from-[#151518]/40 dark:via-[#151518]/80 dark:to-[#151518] px-6">
            <div className="text-center max-w-sm">
              <span className="mx-auto w-14 h-14 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center shadow-lg">
                <CalendarDays className="w-6 h-6" />
              </span>
              <p className="mt-4 text-[16px] font-extrabold text-zinc-900 dark:text-white">
                Vui lòng đăng nhập để thao tác với tính năng này
              </p>
              <p className="mt-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
                Lịch hẹn xem nhà bạn đã đặt sẽ hiện ở đây sau khi đăng nhập.
              </p>
              <Link
                href={authHref("login", "/account")}
                className="mt-5 inline-flex items-center px-5 h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[13px] font-bold no-underline shadow-md hover:-translate-y-px transition-transform"
              >
                Đăng nhập để xem
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

// ─── Trang Tài khoản (vai trò Người dùng) ───────────────────────────────────
export const AccountPage = () => {
  const { user, logout, updateProfile } = useAuth();
  const { favoriteIds } = useFavorites();

  const myViewings = useMyViewings(!!user);
  const [editOpen, setEditOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerKind | null>(null);
  const [ask, confirmDialog] = useConfirmDialog();

  // Khách chưa đăng nhập: trang ở trạng thái khách (không chuyển hướng)
  if (!user) {
    return (
      <>
        <GuestAccountView onOpenDrawer={setDrawer} />
        <InfoDrawer kind={drawer} onClose={() => setDrawer(null)} />
      </>
    );
  }

  const handleLogout = async () => {
    if (!(await ask({ title: "Đăng xuất khỏi tài khoản?", confirmLabel: "Đăng xuất", danger: true }))) return;
    logout(); // ở lại trang: AccountPage tự chuyển sang trạng thái khách
  };

  const joined = user.createdAt;

  return (
    <div className="max-w-[1400px] mx-auto w-full py-4 space-y-6">
      {confirmDialog}
      {/* ── Header ── */}
      <div>
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white">Tài khoản</h1>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Quản lý thông tin cá nhân, lịch xem nhà, đơn đặt cọc và giao dịch của bạn</p>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
        {/* ═════ CỘT TRÁI ═════ */}
        <aside className="space-y-4 lg:sticky lg:top-4">
          <div className="p-5 rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs">
            <div className="flex items-center gap-3">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-14 h-14 rounded-full object-cover" />
              ) : (
                <span className="w-14 h-14 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center text-[17px] font-extrabold">
                  {initials(user.name)}
                </span>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-[16px] font-extrabold text-zinc-900 dark:text-white truncate">{user.name}</p>
                <p className="text-[12.5px] text-zinc-400 truncate">{user.phone || "Chưa có số điện thoại"}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                title="Chỉnh sửa thông tin"
                className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>

            <ul className="mt-5 space-y-3 text-[13px]">
              {[
                { icon: Mail, label: "Email", value: user.email },
                { icon: Phone, label: "Điện thoại", value: user.phone || "Chưa cập nhật" },
                {
                  icon: CalendarCheck,
                  label: "Ngày tham gia",
                  value: joined ? `${formatDate(joined)} · ${monthsSince(joined)} tháng` : "—",
                },
              ].map((row) => (
                <li key={row.label} className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-md bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    <row.icon className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-zinc-400">{row.label}</p>
                    <p className="font-semibold text-zinc-800 dark:text-zinc-100 truncate">{row.value}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <QuickTile icon={CalendarDays} label="Lịch xem" value={myViewings.data?.length ?? 0} />
              <QuickTile icon={Heart} label="BĐS đã lưu" value={favoriteIds.length} href="/favorites" />
              <QuickTile icon={LifeBuoy} label="Hỗ trợ" onClick={() => setDrawer("support")} />
              <QuickTile icon={FileText} label="Điều khoản dịch vụ" onClick={() => setDrawer("terms")} />
            </div>
          </div>

          {/* Tài khoản ngân hàng nhận tiền */}
          <div id="bank-account" className="scroll-mt-6">
            <BankAccountSection userName={user.name} />
          </div>

          {/* Đăng xuất */}
          <button
            type="button"
            onClick={handleLogout}
            className="group relative w-full h-24 rounded-xl overflow-hidden text-left cursor-pointer"
          >
            <img
              src={LOGOUT_BG}
              alt=""
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-linear-to-r from-zinc-900/80 via-zinc-900/50 to-zinc-900/10" />
            <span className="relative flex items-center gap-3.5 h-full px-5">
              <span className="w-11 h-11 rounded-full bg-white flex items-center justify-center text-zinc-900 group-hover:bg-rose-500 group-hover:text-white transition-colors">
                <Power className="w-5 h-5" />
              </span>
              <span>
                <span className="block text-[15px] font-bold text-white">Đăng xuất</span>
                <span className="block text-[12px] text-white/70">Hẹn gặp lại bạn sớm</span>
              </span>
            </span>
          </button>
        </aside>

        {/* ═════ CỘT PHẢI: lịch xem · đặt cọc · giao dịch (API thật) ═════ */}
        <TenantActivity />
      </div>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={{ name: user.name, email: user.email, phone: user.phone ?? "" }}
        onSave={updateProfile}
      />
      <InfoDrawer kind={drawer} onClose={() => setDrawer(null)} />
    </div>
  );
};
