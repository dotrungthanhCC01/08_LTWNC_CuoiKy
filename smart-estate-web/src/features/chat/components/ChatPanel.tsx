"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MessageCircle, SendHorizontal } from "lucide-react";
import type { ChatMessage, ChatSide } from "@/features/chat/lib/chatStore";
import { cn } from "@/lib/utils";

/**
 * Khung hội thoại dùng chung. `variant` chọn bộ màu theo khu:
 * - "console": khu chủ trọ / quản trị (token bg-card, bg-primary — thẻ bo 24px)
 * - "home": web người thuê (trắng / zinc, bo 12px như trang Tài khoản)
 */
export type ChatVariant = "console" | "home";

const V = {
  console: {
    mine: "bg-primary text-primary-foreground rounded-br-md",
    theirs: "bg-secondary text-foreground rounded-bl-md",
    area: "bg-background/60",
    input: "bg-secondary focus-within:ring-foreground/20",
    send: "bg-primary text-primary-foreground",
    chip: "bg-secondary hover:bg-accent text-foreground",
    border: "border-border",
    muted: "text-muted-foreground",
  },
  home: {
    mine: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 rounded-br-md",
    theirs: "bg-white text-zinc-800 border border-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700 rounded-bl-md",
    area: "bg-[#F9F8F6] dark:bg-[#0f0f11]",
    input: "bg-zinc-100 dark:bg-zinc-800 focus-within:ring-zinc-900/15 dark:focus-within:ring-white/20",
    send: "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900",
    chip: "bg-white border border-zinc-200/70 hover:border-zinc-900 text-zinc-700 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-white",
    border: "border-zinc-200/70 dark:border-zinc-800",
    muted: "text-zinc-400",
  },
} as const;

const time = (ms: number) => new Date(ms).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const day = (ms: number) => {
  const d = new Date(ms);
  const today = new Date();
  const yest = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Hôm nay";
  if (d.toDateString() === yest.toDateString()) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" });
};

export const ChatPanel = ({
  messages,
  mySide,
  onSend,
  header,
  variant,
  quickReplies,
  emptyTitle = "Chưa có tin nhắn",
  emptyText = "Gửi tin nhắn đầu tiên để bắt đầu cuộc trò chuyện.",
  placeholder = "Nhập tin nhắn…",
  theirAvatar,
  seenAt,
}: {
  messages: ChatMessage[];
  mySide: ChatSide;
  onSend: (text: string) => void;
  header: ReactNode;
  variant: ChatVariant;
  quickReplies?: string[];
  emptyTitle?: string;
  emptyText?: string;
  placeholder?: string;
  theirAvatar?: ReactNode;
  /** Mốc bên kia đã đọc → hiện "Đã xem" dưới tin cuối của mình */
  seenAt?: number;
}) => {
  const v = V[variant];
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = (value = text) => {
    if (!value.trim()) return;
    onSend(value);
    setText("");
    inputRef.current?.focus();
  };

  const lastMine = [...messages].reverse().find((m) => m.from === mySide);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn("shrink-0 border-b px-5 py-3.5", v.border)}>{header}</div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6", v.area)}>
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className={cn("flex h-14 w-14 items-center justify-center rounded-full", v.theirs)}>
              <MessageCircle className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[14px] font-semibold">{emptyTitle}</p>
              <p className={cn("mt-1 max-w-xs text-[12.5px]", v.muted)}>{emptyText}</p>
            </div>
            {quickReplies && (
              <div className="mt-2 flex max-w-md flex-wrap justify-center gap-2">
                {quickReplies.map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className={cn("rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-colors cursor-pointer", v.chip)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <ol className="space-y-1.5">
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const mine = m.from === mySide;
              const newDay = !prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString();
              const groupEnd = !next || next.from !== m.from || next.at - m.at > 5 * 60_000;
              return (
                <li key={m.id}>
                  {newDay && (
                    <p className={cn("my-4 text-center text-[11px] font-medium capitalize", v.muted)}>{day(m.at)}</p>
                  )}
                  <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                    {!mine && <span className="w-8 shrink-0">{groupEnd && theirAvatar}</span>}
                    <div className={cn("max-w-[78%] sm:max-w-[65%]", mine && "items-end")}>
                      <p className={cn("whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed", mine ? v.mine : v.theirs)}>
                        {m.text}
                      </p>
                      {groupEnd && (
                        <p className={cn("mt-1 px-1 text-[10.5px] tabular-nums", v.muted, mine && "text-right")}>
                          {time(m.at)}
                          {mine && m.id === lastMine?.id && seenAt != null && seenAt >= m.at && " · Đã xem"}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        className={cn("shrink-0 border-t px-4 py-3 sm:px-5", v.border)}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className={cn("flex items-end gap-2 rounded-[22px] py-1.5 pl-4 pr-1.5 ring-1 ring-transparent transition", v.input)}>
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={placeholder}
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-[13.5px] outline-none field-sizing-content"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Gửi"
            className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-opacity disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed", v.send)}
          >
            <SendHorizontal className="h-4 w-4" />
          </button>
        </div>
        <p className={cn("mt-1.5 px-2 text-[10.5px]", v.muted)}>Enter để gửi · Shift + Enter xuống dòng</p>
      </form>
    </div>
  );
};
