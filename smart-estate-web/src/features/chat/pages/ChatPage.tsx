"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Headphones, Loader2, MessageSquare, Send, Building2 } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useChatSocket } from "@/features/chat/context/ChatSocketProvider";
import {
  useConversations,
  useMessages,
  useOpenConversation,
  useSendMessage,
} from "@/features/chat/api/chat.api";
import { MESSAGE_MAX_LENGTH, type Conversation } from "@/features/chat/types/chat.types";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";

type ChatVariant = "user" | "landlord" | "admin";

const TITLE: Record<ChatVariant, string> = {
  user: "Tin nhắn",
  landlord: "Tin nhắn",
  admin: "Hỗ trợ người dùng",
};

const EMPTY_HINT: Record<ChatVariant, string> = {
  user: "Mở một tin đăng và bấm \"Chat trực tiếp\" để nhắn chủ trọ, hoặc liên hệ bộ phận hỗ trợ.",
  landlord: "Người thuê nhắn từ trang tin đăng của bạn sẽ hiện ở đây.",
  admin: "Chưa có yêu cầu hỗ trợ nào.",
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const formatTime = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
};

/** Tên hiển thị của hội thoại theo góc nhìn người đang xem. */
const titleOf = (c: Conversation, meId: string | undefined, isAdmin: boolean) => {
  const others = c.participants.filter((p) => p.userId !== meId);
  if (c.type === "SUPPORT" && !isAdmin) return "Bộ phận hỗ trợ";
  if (others.length === 0) return c.type === "SUPPORT" ? "Yêu cầu hỗ trợ" : "Hội thoại";
  return others.map((p) => p.fullName).join(", ");
};

/**
 * Khung chat dùng chung cho người thuê (/chat), chủ trọ (/landlord/chat) và quản trị viên (/admin/support).
 * Hội thoại đang mở nằm trên URL (?c=<id>) để nút "Chat trực tiếp" ở trang tin mở thẳng vào hội thoại.
 */
export const ChatPage = ({ variant }: { variant: ChatVariant }) => {
  const { user } = useAuth();
  const isAdmin = variant === "admin";
  const { connected } = useChatSocket();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("c");

  const { data: conversations = [], isLoading, error: listError } = useConversations();
  const openSupport = useOpenConversation();
  const select = (id: string) => router.replace(`${pathname}?c=${id}`);

  // Quản trị viên: chỉ hiện hội thoại hỗ trợ
  const visible = useMemo(
    () => (isAdmin ? conversations.filter((c) => c.type === "SUPPORT") : conversations),
    [conversations, isAdmin],
  );
  const selected = visible.find((c) => c.id === selectedId) ?? null;

  const startSupport = () =>
    openSupport.mutate({ type: "SUPPORT" }, { onSuccess: (c) => select(c.id) });

  return (
    <div className="h-[calc(100vh-8rem)] min-h-[520px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr]">
      {/* ── Danh sách hội thoại ── */}
      <aside
        className={cn(
          "border-r border-zinc-200 dark:border-zinc-800 flex flex-col min-h-0",
          selected && "hidden md:flex",
        )}
      >
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100">{TITLE[variant]}</h3>
            <span
              className={cn(
                "ml-auto flex items-center gap-1 text-[10.5px] font-semibold",
                connected ? "text-emerald-500" : "text-zinc-400",
              )}
              title={connected ? "Đang nhận tin trực tiếp" : "Mất kết nối trực tiếp, tin vẫn được lưu"}
            >
              <span className={cn("w-1.5 h-1.5 rounded-full", connected ? "bg-emerald-500" : "bg-zinc-300")} />
              {connected ? "Trực tuyến" : "Ngoại tuyến"}
            </span>
          </div>
          {!isAdmin && (
            <button
              type="button"
              onClick={startSupport}
              disabled={openSupport.isPending}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition disabled:opacity-60"
            >
              <Headphones className="w-4 h-4" />
              Liên hệ bộ phận hỗ trợ
            </button>
          )}
          {openSupport.error && <p className="text-[11.5px] text-rose-500">{getErrorMessage(openSupport.error)}</p>}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading && (
            <div className="flex justify-center py-8 text-zinc-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          )}
          {listError && <p className="p-3 text-[12px] text-rose-500">{getErrorMessage(listError)}</p>}
          {!isLoading && !listError && visible.length === 0 && (
            <p className="p-4 text-[12.5px] text-zinc-500 leading-relaxed">{EMPTY_HINT[variant]}</p>
          )}
          {visible.map((c) => {
            const name = titleOf(c, user?.id, isAdmin);
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => select(c.id)}
                className={cn(
                  "w-full text-left p-3 rounded-xl flex items-center gap-3 transition border",
                  active
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/30"
                    : "border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/60",
                )}
              >
                <div className="w-10 h-10 shrink-0 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-xs">
                  {c.type === "SUPPORT" && !isAdmin ? <Headphones className="w-4 h-4" /> : initials(name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[13px] text-zinc-900 dark:text-zinc-100 truncate">{name}</p>
                    <span className="ml-auto text-[10.5px] text-zinc-400 shrink-0">
                      {formatTime(c.lastMessageAt ?? c.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-zinc-500 truncate">
                    {c.lastMessagePreview ?? "Chưa có tin nhắn"}
                  </p>
                  {c.listingId && (
                    <p className="text-[10.5px] text-zinc-400 flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3" /> Về một tin đăng
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* ── Khung tin nhắn ── */}
      {selected ? (
        <ChatWindow
          key={selected.id}
          conversation={selected}
          title={titleOf(selected, user?.id, isAdmin)}
          meId={user?.id}
          onBack={() => router.replace(pathname)}
        />
      ) : (
        <div className="hidden md:flex flex-col items-center justify-center gap-2 bg-zinc-50 dark:bg-zinc-950 text-zinc-400 text-[13px]">
          <MessageSquare className="w-8 h-8" />
          Chọn một hội thoại để bắt đầu
        </div>
      )}
    </div>
  );
};

const ChatWindow = ({
  conversation,
  title,
  meId,
  onBack,
}: {
  conversation: Conversation;
  title: string;
  meId: string | undefined;
  onBack: () => void;
}) => {
  const { messages, isLoading, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useMessages(
    conversation.id,
  );
  const send = useSendMessage();
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  // Tin mới (gửi hoặc nhận qua socket) → cuộn xuống cuối
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  const trimmed = text.trim();
  const tooLong = trimmed.length > MESSAGE_MAX_LENGTH;
  const canSend = trimmed.length > 0 && !tooLong && !send.isPending;

  const submit = () => {
    if (!canSend) return;
    send.mutate(
      { conversationId: conversation.id, text: trimmed },
      { onSuccess: () => setText("") },
    );
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <section className="flex flex-col min-h-0 bg-zinc-50 dark:bg-zinc-950">
      <header className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center gap-3">
        <button type="button" onClick={onBack} className="md:hidden text-[12px] font-semibold text-zinc-500">
          ← Quay lại
        </button>
        <div className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-xs">
          {initials(title)}
        </div>
        <div className="min-w-0">
          <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">{title}</h4>
          <span className="text-[10.5px] text-zinc-400">
            {conversation.type === "SUPPORT" ? "Kênh hỗ trợ" : "Người thuê – chủ trọ"}
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {hasNextPage && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="text-[11.5px] font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {isFetchingNextPage ? "Đang tải…" : "Xem tin cũ hơn"}
            </button>
          </div>
        )}
        {isLoading && (
          <div className="flex justify-center py-8 text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        )}
        {error && <p className="text-[12px] text-rose-500 text-center">{getErrorMessage(error)}</p>}
        {!isLoading && !error && messages.length === 0 && (
          <p className="text-center text-[12.5px] text-zinc-400 py-8">Hãy gửi tin nhắn đầu tiên.</p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === meId;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[75%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-wrap break-words shadow-xs",
                  mine
                    ? "bg-emerald-600 text-white rounded-br-md"
                    : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-md",
                )}
              >
                {m.text}
                <div className={cn("text-[10px] mt-1 text-right", mine ? "text-emerald-100" : "text-zinc-400")}>
                  {formatTime(m.createdAt)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <footer className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-1.5">
        {send.error && <p className="text-[11.5px] text-rose-500">{getErrorMessage(send.error)}</p>}
        <div className="flex gap-2 items-end">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
            className="flex-1 resize-none max-h-32 px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            title="Gửi"
            className="p-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        {tooLong && (
          <p className="text-[11px] text-rose-500">
            Tin nhắn dài {trimmed.length}/{MESSAGE_MAX_LENGTH} ký tự
          </p>
        )}
      </footer>
    </section>
  );
};
