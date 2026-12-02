"use client";

import { ExternalLink, FileText, ImageOff } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";

/**
 * Xem bill chuyển khoản admin tải lên (ảnh JPEG/PNG hoặc PDF).
 * Link do BE ký, hết hạn sau ~15 phút: danh sách tự tải lại nên mở lại là có link mới.
 */
export const ReceiptViewer = ({
  url,
  title,
  open,
  onOpenChange,
  footer,
}: {
  url: string;
  title: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  footer?: React.ReactNode;
}) => {
  const [broken, setBroken] = useState(false);
  const isPdf = /\.pdf(\?|$)/i.test(url);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} className="max-w-xl">
      <div className="border-b border-border px-6 py-4">
        <h2 className="text-[16px] font-semibold">Bill chuyển khoản</h2>
        <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{title}</p>
      </div>
      <div className="bg-secondary/50 px-6 py-5">
        {isPdf ? (
          <a href={url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-card px-4 py-10 text-[13px] font-semibold no-underline">
            <FileText className="h-5 w-5" /> Mở chứng từ PDF <ExternalLink className="h-4 w-4" />
          </a>
        ) : broken ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-[12.5px] text-muted-foreground">
            <ImageOff className="h-6 w-6" />
            Link ảnh đã hết hạn — bấm Làm mới rồi mở lại.
          </div>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" title="Mở ảnh gốc">
            <img src={url} alt="Bill chuyển khoản" onError={() => setBroken(true)} className="mx-auto max-h-[60vh] rounded-xl object-contain" />
          </a>
        )}
      </div>
      {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
    </Dialog>
  );
};

/** Nút "Xem bill" mở hộp xem ảnh (dùng ở danh sách hoàn / rút của admin) */
export const ReceiptButton = ({ url, title, label = "Xem bill đã gửi", className }: { url: string; title: string; label?: string; className?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? "mt-2 inline-flex items-center gap-1 text-[12px] font-medium underline underline-offset-2 cursor-pointer"}
      >
        <FileText className="h-3.5 w-3.5" /> {label}
      </button>
      <ReceiptViewer url={url} title={title} open={open} onOpenChange={setOpen} />
    </>
  );
};
