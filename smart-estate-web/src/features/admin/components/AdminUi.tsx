"use client";

import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Thẻ nền trắng bo tròn — cùng ngôn ngữ thiết kế với khu chủ trọ */
export const panel = "rounded-[24px] bg-card";

export const PageHeader = ({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-[26px] font-medium tracking-tight leading-none">{title}</h1>
      {desc && <p className="mt-2 text-[13px] text-muted-foreground">{desc}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const SampleBadge = ({ title = "BE chưa có API — số liệu minh họa" }: { title?: string }) => (
  <span title={title} className="inline-flex h-6 items-center rounded-full bg-[#F0E5CE] px-2 text-[10.5px] font-semibold text-[#765A22] dark:bg-[#352C1A] dark:text-[#DCC28E] cursor-help">
    Dữ liệu mẫu
  </span>
);

export const LiveBadge = () => (
  <span title="Dữ liệu thật từ BE" className="inline-flex h-6 items-center gap-1 rounded-full bg-[#DFE8DA] px-2 text-[10.5px] font-semibold text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]">
    <span className="h-1.5 w-1.5 rounded-full bg-current" /> API thật
  </span>
);

export const Notice = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-2 rounded-2xl bg-secondary px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
    <Info className="mt-px h-4 w-4 shrink-0" />
    <span>{children}</span>
  </p>
);

export const Tabs = <K extends string>({
  value,
  onChange,
  items,
}: {
  value: K;
  onChange: (k: K) => void;
  items: { key: K; label: string; count?: number; alert?: boolean }[];
}) => (
  <div className="flex flex-wrap gap-2">
    {items.map((t) => (
      <button
        key={t.key}
        type="button"
        onClick={() => onChange(t.key)}
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors cursor-pointer",
          value === t.key ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
        )}
      >
        {t.label}
        {t.count != null && (
          <span
            className={cn(
              "min-w-5 rounded-full px-1.5 text-[11px] tabular-nums",
              t.alert && t.count > 0 ? "bg-[#C9A253] text-[#121212]" : "opacity-60",
            )}
          >
            {t.count}
          </span>
        )}
      </button>
    ))}
  </div>
);

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export const Avatar = ({ name, className }: { name: string; className?: string }) => (
  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-[12px] font-semibold", className)}>
    {initials(name)}
  </span>
);

export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("vi-VN") : "—");
export const fmtDateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-[24px] bg-card py-16 text-center text-[13px] text-muted-foreground">{children}</div>
);

export const inputCls =
  "w-full h-11 rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground";
export const labelCls = "mb-1.5 block text-[12px] font-medium text-muted-foreground";
export const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
export const btnGhost =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-background px-4 text-[13px] font-medium transition-colors hover:bg-secondary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
export const btnDanger =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#F1DDD5] px-4 text-[13px] font-semibold text-[#86402F] transition-colors hover:bg-[#EACFC4] dark:bg-[#38221C] dark:text-[#E3AE9F] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
