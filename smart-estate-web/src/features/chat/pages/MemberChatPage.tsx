"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Clock, Headset, LockKeyhole, ShieldCheck, Wallet, Undo2, FileCheck2, Banknote } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authHref } from "@/features/auth/context/AuthPromptContext";
import { ChatPanel, type ChatVariant } from "@/features/chat/components/ChatPanel";
import { markChatRead, sendChatMessage, useChatThreads, type MemberRole } from "@/features/chat/lib/chatStore";
import { cn } from "@/lib/utils";

const TOPICS: Record<MemberRole, { icon: typeof Wallet; text: string }[]> = {
  landlord: [
    { icon: Banknote, text: "Tôi muốn hỏi về lệnh rút tiền cọc" },
    { icon: FileCheck2, text: "Tin đăng của tôi bị từ chối, cần hỗ trợ" },
    { icon: Wallet, text: "Tôi chưa nhận được tiền admin đã chuyển" },
  ],
  user: [
    { icon: Wallet, text: "Tôi đã thanh toán cọc nhưng đơn chưa cập nhật" },
    { icon: Undo2, text: "Tôi muốn hỏi về hoàn tiền cọc" },
    { icon: ShieldCheck, text: "Tôi cần hỗ trợ khi nhận phòng" },
  ],
};

/** Bộ màu theo khu: chủ trọ dùng token console, người thuê dùng trắng / zinc của web người dùng */
const SKIN: Record<ChatVariant, { card: string; title: string; muted: string; icon: string; topic: string }> = {
  console: {
    card: "rounded-[24px] bg-card",
    title: "text-[26px] font-medium tracking-tight leading-none",
    muted: "text-muted-foreground",
    icon: "bg-secondary",
    topic: "bg-secondary hover:bg-accent",
  },
  home: {
    card: "rounded-xl bg-white dark:bg-[#151518] border border-zinc-200/70 dark:border-zinc-800 shadow-xs",
    title: "text-[1.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white",
    muted: "text-zinc-500 dark:text-zinc-400",
    icon: "bg-zinc-100 dark:bg-zinc-800",
    topic: "bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800",
  },
};

const SupportAvatar = ({ variant }: { variant: ChatVariant }) => (
  <span
    className={cn(
      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
      variant === "console" ? "bg-primary text-primary-foreground" : "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900",
    )}
  >
    <Headset className="h-4 w-4" />
  </span>
);

/** Tin nhắn với bộ phận hỗ trợ Smart Estate — dùng cho chủ trọ (/landlord/chat) và người thuê (/messages) */
export const MemberChatPage = ({ role, variant }: { role: MemberRole; variant: ChatVariant }) => {
  const { user } = useAuth();
  const threads = useChatThreads();
  const sk = SKIN[variant];
  const thread = user ? threads[user.id] : undefined;
  const messages = thread?.messages ?? [];
  const lastAt = messages.at(-1)?.at;

  useEffect(() => {
    if (user) markChatRead(user.id, "member");
  }, [user, lastAt]);

  if (!user) {
    return (
      <div className={cn(sk.card, "mx-auto mt-10 flex max-w-md flex-col items-center gap-3 px-6 py-12 text-center")}>
        <LockKeyhole className="h-7 w-7" />
        <p className="text-[15px] font-semibold">Đăng nhập để nhắn tin với Smart Estate</p>
        <Link href={authHref("login", "/messages")} className="h-10 rounded-full bg-zinc-900 px-5 text-[13px] font-semibold leading-10 text-white no-underline dark:bg-white dark:text-zinc-900">
          Đăng nhập
        </Link>
      </div>
    );
  }

  const member = { memberId: user.id, memberName: user.name, memberRole: role, memberEmail: user.email };
  const send = (text: string) => sendChatMessage(member, "member", text);

  return (
    <div className={cn("w-full space-y-5", variant === "home" && "mx-auto max-w-[1400px] py-4")}>
      <div>
        <h1 className={sk.title}>Tin nhắn</h1>
        <p className={cn("mt-2 text-[13px]", sk.muted)}>Trao đổi trực tiếp với bộ phận hỗ trợ Smart Estate</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className={cn(sk.card, "h-[calc(100dvh-220px)] min-h-[500px] overflow-hidden")}>
          <ChatPanel
            variant={variant}
            mySide="member"
            messages={messages}
            seenAt={thread?.adminReadAt}
            theirAvatar={<SupportAvatar variant={variant} />}
            quickReplies={TOPICS[role].map((t) => t.text)}
            emptyTitle={`Xin chào ${user.name.split(" ").at(-1)}!`}
            emptyText="Bạn cần hỗ trợ gì? Chọn một chủ đề bên dưới hoặc nhập câu hỏi của bạn."
            placeholder="Nhập tin nhắn cho bộ phận hỗ trợ…"
            onSend={send}
            header={
              <div className="flex items-center gap-3">
                <span className="relative">
                  <SupportAvatar variant={variant} />
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />
                </span>
                <div>
                  <p className="text-[14.5px] font-semibold">Hỗ trợ Smart Estate</p>
                  <p className={cn("text-[11.5px]", sk.muted)}>Thường trả lời trong vài phút</p>
                </div>
              </div>
            }
          />
        </div>

        <aside className="space-y-4">
          <section className={cn(sk.card, "p-5")}>
            <p className="text-[14px] font-semibold">Chủ đề thường gặp</p>
            <div className="mt-3 space-y-2">
              {TOPICS[role].map((t) => (
                <button
                  key={t.text}
                  type="button"
                  onClick={() => send(t.text)}
                  className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[12.5px] font-medium transition-colors cursor-pointer", sk.topic)}
                >
                  <t.icon className="h-4 w-4 shrink-0" />
                  {t.text}
                </button>
              ))}
            </div>
          </section>
          <section className={cn(sk.card, "space-y-3 p-5 text-[12.5px]")}>
            <p className="text-[14px] font-semibold">Giờ hỗ trợ</p>
            <p className={cn("flex items-center gap-2.5", sk.muted)}>
              <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", sk.icon)}>
                <Clock className="h-3.5 w-3.5" />
              </span>
              8:00 – 21:00, tất cả các ngày
            </p>
            <p className={cn("flex items-center gap-2.5", sk.muted)}>
              <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", sk.icon)}>
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              Không gửi mật khẩu hay mã OTP qua tin nhắn
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
};
