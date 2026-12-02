"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  MessageCircle,
  Plus,
  Ruler,
  Search,
  Star,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { useTickets, type TicketCategory, type TicketStatus } from "@/features/tickets/context/TicketContext";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useMyDeposits, type RentalDeposit } from "@/features/rental/api/rental.api";
import { useBeProperty } from "@/features/properties/api/properties.api";
import { CustomSelect } from "@/components/ui/select";
import { StatusPill } from "@/features/rental/components/RentalUi";
import { dt, shortId, vnd, type Tone } from "@/features/rental/lib/labels";
import { cn } from "@/lib/utils";

const card = "rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs";
const FALLBACK_IMG = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80";

const TICKET_TONE: Record<TicketStatus, Tone> = {
  "Mới tạo": "neutral",
  "Đang xử lý": "info",
  "Chờ nghiệm thu": "warning",
  "Hoàn thành": "success",
};
const CATEGORIES: TicketCategory[] = ["Điện", "Nước", "Nội thất", "Khác"];

/** Đơn đã nhận phòng (người thuê thấy là "Đã nhận phòng"), mới nhất trước — mỗi đơn là một nơi đang thuê */
const rentedOf = (deposits: RentalDeposit[] | undefined) =>
  (deposits ?? [])
    .filter((d) => d.status === "RELEASED" || d.status === "WITHDRAWN")
    .sort((a, b) => (b.releasedAt ?? b.createdAt).localeCompare(a.releasedAt ?? a.createdAt));

/**
 * Quản lý BĐS của người thuê (dữ liệu thật từ đơn đặt cọc đã nhận phòng). Thường thuê 1 nơi → 1 khối lớn;
 * thuê nhiều nơi (vd thuê hộ người thân) → dải chọn nhà phía trên, khối lớn hiện nhà đang chọn,
 * yêu cầu sửa chữa lọc theo nhà đó.
 */
export const MyPropertiesPage = () => {
  const { user } = useAuth();
  const deposits = useMyDeposits(!!user);
  const rentals = rentedOf(deposits.data);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const current = rentals.find((d) => d.id === selectedId) ?? rentals[0];
  const { tickets, createTicket, rateTicket } = useTickets();
  // Nhiều nhà: chỉ hiện yêu cầu của nhà đang chọn
  const myTickets = tickets.filter((t) => t.userId === user?.id && (!current || rentals.length < 2 || t.propertyId === current.listingId));

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState<TicketCategory>("Điện");
  const [desc, setDesc] = useState("");
  const [ratingModalId, setRatingModalId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || !user) return;
    createTicket({
      userId: user.id,
      propertyId: current.listingId,
      propertyTitle: current.listingTitle,
      landlordId: current.ownerId,
      category,
      description: desc,
      imageUrl: FALLBACK_IMG,
    });
    setIsModalOpen(false);
    setDesc("");
  };

  const handleRate = () => {
    if (ratingModalId) {
      rateTicket(ratingModalId, rating);
      setRatingModalId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 py-4 animate-in fade-in duration-300">
      <div>
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white">Quản lý Bất động sản</h1>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Nhà bạn đang thuê và các yêu cầu hỗ trợ, sửa chữa gửi tới chủ nhà</p>
      </div>

      {/* ── Thuê nhiều nơi: dải chọn nhà ── */}
      {rentals.length > 1 && (
        <section>
          <p className="mb-2 text-[12px] font-semibold text-zinc-500">Bạn đang thuê {rentals.length} nơi — chọn nhà để xem và gửi yêu cầu</p>
          <div className="flex gap-2.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
            {rentals.map((d) => (
              <RentalChip key={d.id} d={d} active={d.id === current?.id} onClick={() => setSelectedId(d.id)} />
            ))}
          </div>
        </section>
      )}

      {/* ── Nhà đang thuê ── */}
      {deposits.isLoading ? (
        <div className={cn(card, "h-[300px] animate-pulse bg-zinc-100 dark:bg-zinc-800/60")} />
      ) : current ? (
        <CurrentHome key={current.id} d={current} onReport={() => setIsModalOpen(true)} />
      ) : (
        <section className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
            <Home className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[15px] font-bold text-zinc-900 dark:text-white">Bạn chưa thuê nhà nào</p>
            <p className="mt-1 max-w-md text-[12.5px] text-zinc-500">
              Sau khi đặt cọc và bấm <b>“Đã nhận phòng”</b> (hoặc tự động sau 3 ngày), nhà bạn thuê sẽ hiện ở đây để gửi yêu cầu sửa chữa.
            </p>
          </div>
          <Link
            href="/properties?type=rent"
            className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-900 px-5 text-[13px] font-semibold text-white no-underline dark:bg-white dark:text-zinc-900"
          >
            <Search className="h-4 w-4" /> Tìm phòng cho thuê
          </Link>
        </section>
      )}

      {/* ── Yêu cầu sửa chữa ── */}
      <section className={cn(card, "p-5")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-extrabold text-zinc-900 dark:text-white">Yêu cầu bảo trì / sửa chữa</h2>
            <p className="text-[12px] text-zinc-400">
              {rentals.length > 1 && current ? <>Của nhà <b className="text-zinc-600 dark:text-zinc-300">{current.listingTitle}</b> · </> : null}
              Báo sự cố điện, nước, nội thất… cho chủ nhà và theo dõi tiến độ
            </p>
          </div>
          {current && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 px-4 text-[12.5px] font-semibold text-white dark:bg-white dark:text-zinc-900 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Tạo yêu cầu
            </button>
          )}
        </div>

        {myTickets.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-zinc-400">Bạn chưa có yêu cầu nào.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            {myTickets.map((ticket) => (
              <li key={ticket.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
                <div className="flex gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                    <Wrench className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-zinc-900 dark:text-white">
                      {ticket.category} — {ticket.propertyTitle}
                    </p>
                    <p className="line-clamp-1 text-[12.5px] text-zinc-500">{ticket.description}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {new Date(ticket.createdAt).toLocaleDateString("vi-VN")}
                      </span>
                      {ticket.appointmentDate && <span>Lịch thợ đến: {ticket.appointmentDate}</span>}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 md:flex-col md:items-end">
                  <StatusPill label={ticket.status} tone={TICKET_TONE[ticket.status]} />
                  {ticket.status === "Chờ nghiệm thu" && (
                    <button
                      type="button"
                      onClick={() => setRatingModalId(ticket.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[12px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Nghiệm thu
                    </button>
                  )}
                  {ticket.status === "Hoàn thành" && ticket.rating && (
                    <span className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: ticket.rating }).map((_, i) => (
                        <Star key={i} className="h-3 w-3" fill="currentColor" />
                      ))}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Modal: tạo yêu cầu (gắn với nhà đang thuê) ── */}
      {isModalOpen && current && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[17px] font-bold text-zinc-900 dark:text-white">Báo sự cố / sửa chữa</h3>
                <p className="text-[12px] text-zinc-500">{current.listingTitle}</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-zinc-500 hover:text-zinc-800 cursor-pointer" aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Danh mục</label>
                <CustomSelect value={category} onChange={(v) => setCategory(v as TicketCategory)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">Mô tả sự cố</label>
                <textarea
                  required
                  rows={4}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Mô tả chi tiết vấn đề..."
                  className="w-full resize-none rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[13px] outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:border-white"
                />
              </div>
              <button type="submit" className="w-full rounded-xl bg-zinc-900 py-2.5 text-[13.5px] font-bold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 cursor-pointer">
                Gửi yêu cầu
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: đánh giá ── */}
      {ratingModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-zinc-900">
            <h3 className="mb-2 text-lg font-bold text-zinc-900 dark:text-white">Đánh giá sửa chữa</h3>
            <p className="mb-6 text-[12px] text-zinc-500">Bạn đánh giá tốc độ xử lý của chủ nhà thế nào?</p>
            <div className="mb-6 flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={cn("transition-colors cursor-pointer", star <= rating ? "text-amber-500" : "text-zinc-300 dark:text-zinc-700")}
                >
                  <Star size={32} fill="currentColor" />
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setRatingModalId(null)} className="flex-1 rounded-xl bg-zinc-100 py-2 text-[13px] font-bold text-zinc-700 cursor-pointer">
                Hủy
              </button>
              <button type="button" onClick={handleRate} className="flex-1 rounded-xl bg-emerald-600 py-2 text-[13px] font-bold text-white hover:bg-emerald-700 cursor-pointer">
                Hoàn tất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/** Một ô trong dải chọn nhà (ảnh nhỏ + tên + ngày nhận phòng) */
const RentalChip = ({ d, active, onClick }: { d: RentalDeposit; active: boolean; onClick: () => void }) => {
  const p = useBeProperty(d.listingId).data;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-[240px] shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition-colors cursor-pointer",
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
          : "border-zinc-200/70 bg-white hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#151518] dark:hover:border-zinc-600",
      )}
    >
      <img src={p?.thumbnailUrl || p?.images?.[0] || FALLBACK_IMG} alt="" className="h-11 w-14 shrink-0 rounded-lg bg-zinc-100 object-cover dark:bg-zinc-800" />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-bold">{d.listingTitle}</span>
        <span className={cn("block truncate text-[11px]", active ? "opacity-70" : "text-zinc-400")}>
          {p?.district ?? "—"} · nhận {d.releasedAt ? dt(d.releasedAt).split(" ").pop() : "—"}
        </span>
      </span>
    </button>
  );
};

/** Khối lớn "Nhà đang thuê": ảnh bên trái, thông tin + thao tác bên phải */
const CurrentHome = ({ d, onReport }: { d: RentalDeposit; onReport: () => void }) => {
  const p = useBeProperty(d.listingId).data;
  const facts = [
    p?.area ? { icon: Ruler, label: `${p.area} m²` } : null,
    p?.bedrooms ? { icon: BedDouble, label: `${p.bedrooms} phòng ngủ` } : null,
  ].filter(Boolean) as { icon: typeof Ruler; label: string }[];

  return (
    <section className={cn(card, "grid overflow-hidden md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
      <div className="relative min-h-[220px] bg-zinc-100 dark:bg-zinc-800">
        <img src={p?.thumbnailUrl || p?.images?.[0] || FALLBACK_IMG} alt={d.listingTitle} className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow">
          <Home className="h-3.5 w-3.5" /> Đang thuê
        </span>
      </div>

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 className="text-[20px] font-extrabold leading-tight text-zinc-900 dark:text-white">{d.listingTitle}</h2>
          {p && (
            <p className="mt-1 flex items-center gap-1 text-[12.5px] text-zinc-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{[p.address, p.district, p.city].filter(Boolean).join(", ")}</span>
            </p>
          )}
          {facts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {facts.map((f) => (
                <span key={f.label} className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 text-[11.5px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  <f.icon className="h-3.5 w-3.5" /> {f.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { icon: Wallet, label: "Giá thuê", value: p?.priceExact ?? p?.priceDisplay ?? "—" },
            { icon: CalendarCheck, label: "Nhận phòng", value: d.releasedAt ? dt(d.releasedAt).split(" ").pop() : "—" },
            { icon: Wallet, label: "Tiền cọc đã đặt", value: vnd(d.amountVnd) },
          ].map((x) => (
            <div key={x.label} className="rounded-xl bg-zinc-50 px-3.5 py-3 dark:bg-zinc-800/50">
              <dt className="flex items-center gap-1 text-[11px] text-zinc-400">
                <x.icon className="h-3.5 w-3.5" /> {x.label}
              </dt>
              <dd className="mt-0.5 truncate text-[13.5px] font-bold tabular-nums text-zinc-900 dark:text-white">{x.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReport}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-900 px-4 text-[13px] font-semibold text-white dark:bg-white dark:text-zinc-900 cursor-pointer"
          >
            <Wrench className="h-4 w-4" /> Báo sự cố / sửa chữa
          </button>
          <Link
            href="/messages"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-4 text-[13px] font-semibold text-zinc-800 no-underline hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white"
          >
            <MessageCircle className="h-4 w-4" /> Nhắn hỗ trợ
          </Link>
          <Link
            href={`/properties/${d.listingId}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-4 text-[13px] font-semibold text-zinc-800 no-underline hover:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:border-white"
          >
            Xem tin <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link href="/payment" className="inline-flex h-10 items-center px-2 text-[12.5px] font-semibold text-zinc-500 no-underline hover:text-zinc-900 dark:hover:text-white">
            Đơn cọc #{shortId(d.id)}
          </Link>
        </div>
      </div>
    </section>
  );
};
