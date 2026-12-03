"use client";

import { useState, type ReactNode } from "react";
import { Loader2, AlertCircle, Inbox } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/axios";
import { TONE_CLS } from "@/features/rental/lib/labels";
import { cn } from "@/lib/utils";

/** Viên trạng thái có màu theo tone */
export const StatusPill = ({ label, tone }: { label: string; tone: keyof typeof TONE_CLS }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[11.5px] font-semibold",
      TONE_CLS[tone],
    )}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
    {label}
  </span>
);

/** Ba trạng thái tải / lỗi / rỗng dùng chung cho các danh sách */
export const ListState = ({
  loading,
  error,
  empty,
  emptyText,
  onRetry,
  children,
}: {
  loading: boolean;
  error: unknown;
  empty: boolean;
  emptyText: string;
  onRetry?: () => void;
  children: ReactNode;
}) => {
  if (loading)
    return (
      <div className="flex items-center justify-center gap-2 py-14 text-[13px] text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Đang tải…
      </div>
    );
  if (error)
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <AlertCircle className="h-7 w-7 text-rose-500" />
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{getErrorMessage(error)}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="text-[12.5px] font-semibold underline cursor-pointer">
            Thử lại
          </button>
        )}
      </div>
    );
  if (empty)
    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <Inbox className="h-8 w-8 text-zinc-300 dark:text-zinc-600" />
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{emptyText}</p>
      </div>
    );
  return <>{children}</>;
};

/** Nút nhỏ trong dòng */
export const RowButton = ({
  children,
  onClick,
  variant = "ghost",
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
      variant === "primary" &&
        "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
      variant === "ghost" &&
        "border border-zinc-200 text-zinc-700 hover:border-zinc-900 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-white",
      variant === "danger" &&
        "border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/30",
    )}
  >
    {children}
  </button>
);

/**
 * Hộp xác nhận thao tác. `withNote` → có ô ghi chú (tùy chọn hoặc bắt buộc).
 * `onConfirm` trả Promise: đóng khi xong, lỗi thì hộp vẫn mở (lỗi đã báo bằng toast ở nơi gọi).
 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  danger,
  withNote,
  noteRequired,
  notePlaceholder,
  notePresets,
  children,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  withNote?: boolean;
  noteRequired?: boolean;
  notePlaceholder?: string;
  notePresets?: string[];
  children?: ReactNode;
  onConfirm: (note: string) => Promise<unknown>;
}) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = !busy && (!noteRequired || note.trim().length > 0);

  const close = (v: boolean) => {
    if (!v) setNote("");
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={close} className="max-w-md">
      <div className="px-6 pt-6 pb-4">
        <h2 className="text-[17px] font-extrabold text-zinc-900 dark:text-white">{title}</h2>
        {description && <div className="mt-1.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">{description}</div>}
        {children && <div className="mt-4">{children}</div>}
        {withNote && (
          <div className="mt-4 space-y-2.5">
            {notePresets && notePresets.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {notePresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNote(preset)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-left text-[11.5px] transition-colors cursor-pointer",
                      note === preset
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800",
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
            <textarea
              rows={3}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder={notePlaceholder ?? (noteRequired ? "Lý do (bắt buộc)" : "Ghi chú (không bắt buộc)")}
              className="w-full resize-none rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-[13.5px] outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-white"
            />
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4 dark:border-zinc-800">
        <RowButton onClick={() => close(false)}>Hủy</RowButton>
        <RowButton
          variant={danger ? "danger" : "primary"}
          disabled={!canSubmit}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm(note.trim());
              close(false);
            } catch {
              // lỗi đã được báo ở nơi gọi
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {confirmLabel}
        </RowButton>
      </div>
    </Dialog>
  );
};
