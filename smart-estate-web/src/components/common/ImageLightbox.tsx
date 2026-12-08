"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { imgFallback } from "@/features/properties/api/properties.api";

export type LightboxImage = { url: string; title: string };

/**
 * Trình xem ảnh toàn màn hình: nút / phím ← → chuyển ảnh, Esc hoặc bấm nền để đóng, dải ảnh nhỏ bên dưới.
 * Gắn thẳng vào <body> (portal) để không bị khung cha có transform/overflow cắt mất.
 */
export const ImageLightbox = ({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: LightboxImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) => {
  const total = images.length;
  const multi = total > 1;
  const step = (delta: number) => onIndexChange((index + delta + total) % total);

  // Phím ← → để chuyển ảnh, Esc để đóng; khóa cuộn trang khi đang mở
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onIndexChange((index + 1) % total);
      else if (e.key === "ArrowLeft") onIndexChange((index - 1 + total) % total);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, total, onClose, onIndexChange]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const current = images[index];
  if (!current) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-zinc-950/95 backdrop-blur-xl text-white animate-in fade-in duration-200"
    >
      {/* Thanh trên: bộ đếm · tiêu đề · đóng */}
      <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-between gap-4 px-4 sm:px-8 py-4">
        <span className="min-w-16 text-[13px] font-semibold text-white/70 tabular-nums">
          {multi ? `${index + 1} / ${total}` : ""}
        </span>
        <p className="flex-1 truncate text-center text-[14px] font-semibold text-white/90">{current.title}</p>
        <div className="min-w-16 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Ảnh chính + nút chuyển hai bên (nằm trong lưới nên không bao giờ bị tràn khỏi màn hình) */}
      <div className="flex-1 min-h-0 w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-6 px-3 sm:px-8">
        {multi ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Ảnh trước"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white hover:text-zinc-900 border border-white/15 flex items-center justify-center transition-all"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        ) : (
          <span />
        )}
        <div className="h-full min-h-0 min-w-0 flex items-center justify-center">
          <img
            key={current.url}
            onClick={(e) => e.stopPropagation()}
            onError={imgFallback}
            src={current.url}
            alt={current.title}
            className="max-w-full max-h-full object-contain rounded-xl shadow-2xl animate-in fade-in zoom-in-95 duration-300"
          />
        </div>
        {multi ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Ảnh sau"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white hover:text-zinc-900 border border-white/15 flex items-center justify-center transition-all"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        ) : (
          <span />
        )}
      </div>

      {/* Dải ảnh nhỏ — có khoảng đệm để viền ảnh đang chọn không bị cắt */}
      {multi ? (
        <div onClick={(e) => e.stopPropagation()} className="w-full px-4 pt-4 pb-3">
          <div className="mx-auto flex w-fit max-w-full gap-2.5 overflow-x-auto p-1.5">
            {images.map((img, i) => (
              <button
                type="button"
                key={i}
                onClick={() => onIndexChange(i)}
                aria-label={`Ảnh ${i + 1}`}
                className={`shrink-0 w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden border-2 transition-all ${
                  i === index ? "border-white opacity-100 scale-105" : "border-transparent opacity-45 hover:opacity-85"
                }`}
              >
                <img onError={imgFallback} src={img.url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          <p className="hidden sm:block mt-1.5 text-center text-[11.5px] text-white/40">Dùng phím ← → để chuyển ảnh · Esc để đóng</p>
        </div>
      ) : (
        <div className="h-6" />
      )}
    </div>,
    document.body,
  );
};
