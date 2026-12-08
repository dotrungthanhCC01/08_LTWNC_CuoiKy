"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUp, CheckCheck, Headphones, Loader2, MessageSquare, Phone, Search, X } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { PUBLIC_USER_ROLE_LABEL, usePublicUser, usePublicUsers, type PublicUser } from "@/features/user/api/public-user.api";
import { useChatSocket, useTypingSender } from "@/features/chat/context/ChatSocketProvider";
import { RefreshButton } from "@/components/common/RefreshButton";
import {
  chatKeys,
  useConversations,
  useMessages,
  useOpenConversation,
  useMarkAllRead,
  useMarkRead,
  useSendMessage,
} from "@/features/chat/api/chat.api";
import { MESSAGE_MAX_LENGTH, type ChatMessage, type Conversation } from "@/features/chat/types/chat.types";
import { ListingRefCard, useListingRef } from "@/features/chat/components/ListingRefCard";
import { listingIdsIn, listingRefMessage, previewText, splitListingLinks } from "@/features/chat/lib/listingRef";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";

type ChatVariant = "user" | "landlord" | "admin";
type Filter = "all" | "TENANT_LANDLORD" | "SUPPORT";

const HEADER: Record<ChatVariant, { title: string; subtitle: string }> = {
  user: { title: "Tin nhắn", subtitle: "Trao đổi trực tiếp với chủ trọ và bộ phận hỗ trợ" },
  landlord: { title: "Tin nhắn", subtitle: "Trả lời người thuê quan tâm tới tin đăng của bạn" },
  admin: { title: "Hỗ trợ người dùng", subtitle: "Yêu cầu hỗ trợ từ người thuê và chủ trọ" },
};

const EMPTY_HINT: Record<ChatVariant, string> = {
  user: "Mở một tin đăng và bấm \"Chat trực tiếp\" để nhắn chủ trọ, hoặc liên hệ bộ phận hỗ trợ.",
  landlord: "Người thuê nhắn từ trang tin đăng của bạn sẽ hiện ở đây.",
  admin: "Chưa có yêu cầu hỗ trợ nào.",
};

/** Nhãn loại hội thoại — cùng bảng màu ấm với nhãn trạng thái tin (landlordStats) */
const TYPE_PILL: Record<Conversation["type"], string> = {
  TENANT_LANDLORD: "bg-[#E2EADD] text-[#3E5638] dark:bg-[#263022] dark:text-[#B7CCAD]",
  SUPPORT: "bg-[#E4E6E8] text-[#4B545E] dark:bg-[#24282C] dark:text-[#B4BCC4]",
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const isToday = (d: Date) => d.toDateString() === new Date().toDateString();

const formatTime = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return isToday(d)
    ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
};

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  if (isToday(d)) return "Hôm nay";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" });
};

/** Tên hiển thị của hội thoại theo góc nhìn người đang xem, ưu tiên hồ sơ công khai mới nhất từ identity. */
const titleOf = (
  c: Conversation,
  meId: string | undefined,
  isAdmin: boolean,
  publicUsers?: Map<string, PublicUser>,
) => {
  const others = c.participants.filter((p) => p.userId !== meId);
  if (c.type === "SUPPORT" && !isAdmin) return "Bộ phận hỗ trợ";
  if (others.length === 0) return c.type === "SUPPORT" ? "Yêu cầu hỗ trợ" : "Hội thoại";
  return others
    .map((p) => {
      const pub = publicUsers?.get(p.userId);
      return pub?.fullName || p.fullName;
    })
    .join(", ");
};

const Avatar = ({
  name,
  support,
  online,
  size = "md",
}: {
  name: string;
  support?: boolean;
  online?: boolean;
  size?: "md" | "sm";
}) => (
  <span
    className={cn(
      "relative shrink-0 rounded-full flex items-center justify-center font-medium",
      size === "md" ? "w-11 h-11 text-[13px]" : "w-9 h-9 text-[12px]",
      support ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground",
    )}
  >
    {support ? <Headphones className="w-4 h-4" /> : initials(name)}
    {online && (
      <span
        aria-label="Đang hoạt động"
        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#4C9A52] ring-2 ring-card"
      />
    )}
  </span>
);

/** Người khác trong hội thoại có ai đang online không (RE.CHAT v1.3). */
const othersOnline = (c: Conversation, meId: string | undefined) =>
  c.participants.some((p) => p.userId !== meId && p.online);

/**
 * Khung chat dùng chung cho người thuê (/chat), chủ trọ (/landlord/chat) và quản trị viên (/admin/support).
 * Hội thoại đang mở nằm trên URL (?c=<id>) để nút "Chat trực tiếp" ở trang tin mở thẳng vào hội thoại.
 */
export const ChatPage = ({ variant }: { variant: ChatVariant }) => {
  const { user } = useAuth();
  const isAdmin = variant === "admin";
  const { connected, typingIn } = useChatSocket();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("c");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const { data: conversations = [], isLoading, error: listError } = useConversations();
  const openSupport = useOpenConversation();
  const select = (id: string) => router.replace(`${pathname}?c=${id}`);

  // Quản trị viên: chỉ hội thoại hỗ trợ.
  // Ẩn hội thoại chưa có tin nào (bấm "Chat trực tiếp" rồi không nhắn), trừ hội thoại đang mở: như Zalo/Messenger,
  // tin đầu tiên gửi đi thì hội thoại mới hiện ở danh sách của cả hai bên.
  const scoped = useMemo(
    () =>
      conversations.filter(
        (c) => (!isAdmin || c.type === "SUPPORT") && (c.lastMessageAt !== null || c.id === selectedId),
      ),
    [conversations, isAdmin, selectedId],
  );

  // Nạp hồ sơ công khai cho đối phương trong danh sách hội thoại để luôn hiện đúng tên thật + SĐT người đăng tin
  const partnerIds = useMemo(
    () =>
      scoped.flatMap((c) =>
        c.type === "SUPPORT" && !isAdmin
          ? []
          : c.participants.filter((p) => p.userId !== user?.id).map((p) => p.userId),
      ),
    [scoped, user?.id, isAdmin],
  );
  const { byId: publicUsers } = usePublicUsers(partnerIds);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return scoped.filter(
      (c) =>
        (filter === "all" || c.type === filter) &&
        (!term || titleOf(c, user?.id, isAdmin, publicUsers).toLowerCase().includes(term)),
    );
  }, [scoped, filter, q, user?.id, isAdmin, publicUsers]);
  const selected = scoped.find((c) => c.id === selectedId) ?? null;

  // Link "Nhắn tin" từ trang khác (vd /admin/chat?with=<userId> ở trang đặt cọc): mở hội thoại hỗ trợ của người đó.
  // BE chỉ cho người dùng mở hội thoại hỗ trợ, admin không tự mở mới được → chưa có thì báo.
  const withUserId = isAdmin && !selectedId ? searchParams.get("with") : null;
  const withConv = withUserId ? scoped.find((c) => c.participants.some((p) => p.userId === withUserId)) : undefined;
  const withMissing = !!withUserId && !isLoading && !withConv;
  useEffect(() => {
    if (withConv) router.replace(`${pathname}?c=${withConv.id}`);
  }, [withConv, pathname, router]);
  // Đánh dấu đã đọc tất cả (RE.CHAT v1.4: admin đánh dấu hội thoại hỗ trợ chưa trả lời cũng được, BE thêm vào hội thoại)
  const unreadIds = scoped.filter((c) => c.unreadCount > 0).map((c) => c.id);
  const unreadTotal = scoped.reduce((sum, c) => sum + c.unreadCount, 0);
  const markAll = useMarkAllRead(user?.id);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "Tất cả" },
    { key: "TENANT_LANDLORD", label: variant === "landlord" ? "Người thuê" : "Chủ trọ" },
    { key: "SUPPORT", label: "Hỗ trợ" },
  ];

  const startSupport = () => openSupport.mutate({ type: "SUPPORT" }, { onSuccess: (c) => select(c.id) });

  return (
    // translate="no": web khai lang="en" nên Chrome tự dịch nhầm ("chủ trọ" → "chủ tịch") và làm vỡ DOM của React
    <div className="space-y-5" translate="no">
      {/* ── Tiêu đề ── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-tight leading-none">{HEADER[variant].title}</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">{HEADER[variant].subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Tin mới đến qua socket; nút này tải lại danh sách hội thoại + tin khi mất kết nối hoặc nghi lệch */}
          <RefreshButton keys={[chatKeys.all]} className="h-10" />
          <span
            className="flex items-center gap-2 h-10 px-4 rounded-full bg-card text-[13px] whitespace-nowrap"
            title={connected ? "Tin mới hiện ngay" : "Mất kết nối trực tiếp — tin vẫn được lưu, sẽ tải bù khi nối lại"}
          >
            <span className={cn("w-2 h-2 rounded-full", connected ? "bg-[#6B8A60]" : "bg-[#B4B0A8]")} />
            <span>{connected ? "Trực tuyến" : "Ngoại tuyến"}</span>
          </span>
          {!isAdmin && (
            <button
              type="button"
              onClick={startSupport}
              disabled={openSupport.isPending}
              className="flex items-center gap-2 px-4 h-10 rounded-full bg-primary text-primary-foreground text-[13px] font-medium whitespace-nowrap transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {openSupport.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Headphones className="w-4 h-4" />}
              <span>Liên hệ hỗ trợ</span>
            </button>
          )}
        </div>
      </div>
      {openSupport.error && <p className="text-[12.5px] text-[#86402F]">{getErrorMessage(openSupport.error)}</p>}

      {/* ── Lọc ── */}
      {!isAdmin && (
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const n = f.key === "all" ? scoped.length : scoped.filter((c) => c.type === f.key).length;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "px-4 h-10 rounded-full text-[13px] font-medium transition-colors cursor-pointer",
                  filter === f.key ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
                )}
              >
                {f.label} <span className="ml-1 opacity-60 tabular-nums">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 h-[calc(100dvh-15rem)] min-h-[440px] md:h-[calc(100vh-17rem)] md:min-h-[520px]">
        {/* ── Danh sách hội thoại ── */}
        <aside className={cn("rounded-[28px] bg-card p-2 flex flex-col min-h-0", selected && "hidden md:flex")}>
          <label className="flex items-center gap-2 h-10 px-3.5 m-2 rounded-full bg-background">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên"
              className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
            />
          </label>
          {unreadTotal > 0 && (
            <div className="flex items-center justify-between gap-2 px-3.5 pb-2 text-[12px]">
              <span className="text-muted-foreground tabular-nums">{unreadTotal} tin chưa đọc</span>
              <button
                type="button"
                onClick={() => markAll.mutate(unreadIds)}
                disabled={markAll.isPending}
                className="flex items-center gap-1.5 font-medium text-foreground hover:underline disabled:opacity-60 cursor-pointer"
              >
                {markAll.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCheck className="w-3.5 h-3.5" />}
                Đánh dấu đã đọc tất cả
              </button>
            </div>
          )}
          {markAll.error && <p className="px-3.5 pb-2 text-[12px] text-[#86402F]">{getErrorMessage(markAll.error)}</p>}

          <div className="flex-1 overflow-y-auto px-1 pb-1 space-y-1">
            {isLoading && (
              <div className="flex justify-center py-10 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            )}
            {listError && <p className="p-3 text-[12.5px] text-[#86402F]">{getErrorMessage(listError)}</p>}
            {withMissing && (
              <p className="p-3 text-[12.5px] text-amber-600 dark:text-amber-400">
                Người này chưa gửi yêu cầu hỗ trợ nên chưa có hội thoại. Quản trị viên chỉ trả lời được khi họ nhắn trước.
              </p>
            )}
            {!isLoading && !listError && visible.length === 0 && (
              <p className="px-3 py-6 text-[13px] text-muted-foreground leading-relaxed">
                {scoped.length === 0 ? EMPTY_HINT[variant] : "Không có hội thoại nào khớp."}
              </p>
            )}
            {visible.map((c) => {
              const name = titleOf(c, user?.id, isAdmin, publicUsers);
              const active = c.id === selectedId;
              const unread = !active && c.unreadCount > 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => select(c.id)}
                  className={cn(
                    "w-full text-left p-2.5 rounded-[20px] flex items-center gap-3 transition-colors cursor-pointer",
                    active ? "bg-secondary" : "hover:bg-background",
                  )}
                >
                  <Avatar
                    name={name}
                    support={c.type === "SUPPORT" && !isAdmin}
                    online={!(c.type === "SUPPORT" && !isAdmin) && othersOnline(c, user?.id)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={cn("text-[13.5px] truncate", unread ? "font-semibold" : "font-medium")}>
                        {name}
                      </p>
                      <span className="ml-auto text-[11px] text-muted-foreground tabular-nums shrink-0">
                        {formatTime(c.lastMessageAt ?? c.createdAt)}
                      </span>
                    </div>
                    {typingIn(c.id).length > 0 ? (
                      <p className="text-[12.5px] font-medium text-[#3E5638] dark:text-[#B7CCAD] truncate">đang nhập…</p>
                    ) : (
                      <div className="flex items-center gap-2">
                        <p
                          className={cn(
                            "flex-1 text-[12.5px] truncate",
                            unread ? "text-foreground font-medium" : "text-muted-foreground",
                          )}
                        >
                          {c.lastMessagePreview ? previewText(c.lastMessagePreview) : "Chưa có tin nhắn"}
                        </p>
                        {unread && (
                          <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-medium flex items-center justify-center tabular-nums">
                            {c.unreadCount > 99 ? "99+" : c.unreadCount}
                          </span>
                        )}
                      </div>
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
            title={titleOf(selected, user?.id, isAdmin, publicUsers)}
            supportAvatar={selected.type === "SUPPORT" && !isAdmin}
            meId={user?.id}
            onBack={() => router.replace(pathname)}
            askingListingId={!isAdmin && selected.type === "TENANT_LANDLORD" ? searchParams.get("listing") : null}
            onAskingDone={() => router.replace(`${pathname}?c=${selected.id}`)}
          />
        ) : (
          <div className="hidden md:flex rounded-[28px] bg-card flex-col items-center justify-center gap-3 text-center px-6">
            <span className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-muted-foreground" />
            </span>
            <p className="text-[15px] font-medium">Chọn một hội thoại</p>
            <p className="text-[13px] text-muted-foreground max-w-xs">
              Tin nhắn mới hiện ngay khi bạn đang trực tuyến.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const ChatWindow = ({
  conversation,
  title,
  supportAvatar,
  meId,
  onBack,
  askingListingId,
  onAskingDone,
}: {
  conversation: Conversation;
  title: string;
  supportAvatar: boolean;
  meId: string | undefined;
  onBack: () => void;
  /** Vào từ nút "Chat trực tiếp" của một tin (?listing=): tin đầu tiên gửi đi kèm thẻ tin đó */
  askingListingId: string | null;
  onAskingDone: () => void;
}) => {
  const { messages, isLoading, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useMessages(
    conversation.id,
  );
  const send = useSendMessage();
  const markRead = useMarkRead(meId);
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  const primaryOther = !supportAvatar
    ? conversation.participants.find((p) => p.userId !== meId)
    : undefined;
  const { data: partnerProfile } = usePublicUser(primaryOther?.userId);
  const displayTitle = !supportAvatar && partnerProfile?.fullName ? partnerProfile.fullName : title;

  // "Đang nhập": bên mình báo đi khi gõ; bên kia hiện bong bóng ba chấm
  const { typingIn } = useChatSocket();
  const typist = useTypingSender(conversation.id);
  const typingNames = typingIn(conversation.id).map(
    (id) => conversation.participants.find((p) => p.userId === id)?.fullName ?? "Ai đó",
  );
  const someoneTyping = typingNames.length > 0;

  // Đã xem (RE.CHAT v1.3): đang mở hội thoại thì đánh dấu đã đọc lúc mở và mỗi khi có tin mới của người khác
  const lastOtherId = [...messages].reverse().find((m) => m.senderId !== meId)?.id;
  const { mutate: markReadMutate } = markRead;
  useEffect(() => {
    if (document.visibilityState === "visible") markReadMutate(conversation.id);
  }, [conversation.id, lastOtherId, markReadMutate]);

  // "Đã xem" dưới tin cuối của mình: có người khác đọc tới thời điểm tin đó chưa
  const myLast = [...messages].reverse().find((m) => m.senderId === meId);
  const seenBy = myLast
    ? conversation.participants.filter(
        (p) => p.userId !== meId && p.lastReadAt && p.lastReadAt >= myLast.createdAt,
      )
    : [];
  const partnerOnline = othersOnline(conversation, meId);

  // Tin mới (gửi hoặc nhận qua socket) hoặc bên kia bắt đầu gõ → cuộn xuống cuối
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastId, someoneTyping]);

  const trimmed = text.trim();
  const tooLong = trimmed.length > MESSAGE_MAX_LENGTH;
  const canSend = trimmed.length > 0 && !tooLong && !send.isPending;

  // Phòng đang hỏi: chỉ gửi thẻ khi tin đăng được nhắc gần nhất trong hội thoại là phòng khác
  const lastRefId = [...messages].reverse().flatMap((m) => listingIdsIn(m.text).reverse())[0];
  const asking = askingListingId?.toLowerCase();
  const pendingRef = !!asking && !isLoading && asking !== lastRefId ? asking : null;
  const { data: askingListing } = useListingRef(pendingRef ?? undefined);

  const submit = async () => {
    if (!canSend) return;
    typist.stop();
    try {
      if (pendingRef) {
        await send.mutateAsync({
          conversationId: conversation.id,
          text: listingRefMessage(pendingRef, askingListing?.title),
        });
      }
      await send.mutateAsync({ conversationId: conversation.id, text: trimmed });
      setText("");
      if (askingListingId) onAskingDone();
    } catch {
      // lỗi hiện ở dòng send.error bên dưới
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <section className="rounded-[28px] bg-card flex flex-col min-h-0 overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại danh sách"
          className="md:hidden w-9 h-9 rounded-full bg-background flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Avatar name={displayTitle} support={supportAvatar} online={!supportAvatar && partnerOnline} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <p className="font-medium text-[14.5px] truncate">{displayTitle}</p>
            {!supportAvatar && partnerProfile?.role && (
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-secondary text-[10.5px] font-medium text-foreground">
                {PUBLIC_USER_ROLE_LABEL[partnerProfile.role]}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            {!supportAvatar && partnerOnline && (
              <span className="text-[11.5px] text-[#4C9A52]">Đang hoạt động</span>
            )}
            {!supportAvatar && partnerProfile?.phone && (
              <a
                href={`tel:${partnerProfile.phone}`}
                className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground transition-colors tabular-nums"
              >
                <Phone className="w-3 h-3" />
                {partnerProfile.phone}
              </a>
            )}
            <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium", TYPE_PILL[conversation.type])}>
              {conversation.type === "SUPPORT" ? "Kênh hỗ trợ" : "Người thuê – chủ trọ"}
            </span>
          </div>
        </div>
      </header>
      {/* Hội thoại cũ tạo theo từng tin (có listingId): hiện thẻ tin đó ở đầu */}
      {conversation.listingId && (
        <div className="px-5 pb-3">
          <ListingRefCard listingId={conversation.listingId} compact />
        </div>
      )}

      <div className="flex-1 overflow-y-auto mx-2 rounded-[22px] bg-background px-4 py-4 space-y-1.5">
        {hasNextPage && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="px-3 h-8 rounded-full bg-card text-[12px] font-medium hover:bg-secondary transition-colors cursor-pointer"
            >
              {isFetchingNextPage ? "Đang tải…" : "Xem tin cũ hơn"}
            </button>
          </div>
        )}
        {isLoading && (
          <div className="flex justify-center py-10 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        )}
        {error && <p className="text-[12.5px] text-[#86402F] text-center">{getErrorMessage(error)}</p>}
        {!isLoading && !error && messages.length === 0 && (
          <p className="text-center text-[13px] text-muted-foreground py-10">Hãy gửi tin nhắn đầu tiên.</p>
        )}
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 || dayLabel(messages[i - 1].createdAt) !== dayLabel(m.createdAt)) && (
              <div className="flex justify-center py-2">
                <span className="px-3 py-1 rounded-full bg-card text-[11px] text-muted-foreground">
                  {dayLabel(m.createdAt)}
                </span>
              </div>
            )}
            <Bubble message={m} mine={m.senderId === meId} />
            {m.id === myLast?.id && (
              <p className="text-right pr-1 text-[11px] text-muted-foreground">
                {seenBy.length > 0 ? "Đã xem" : "Đã gửi"}
              </p>
            )}
          </Fragment>
        ))}
        {someoneTyping && <TypingBubble names={typingNames} />}
        <div ref={bottomRef} />
      </div>

      <footer className="p-3 space-y-1.5">
        {pendingRef && (
          <div className="flex items-start gap-2 px-1">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[11.5px] text-muted-foreground">Bạn đang hỏi về (gửi kèm tin nhắn đầu tiên):</p>
              <ListingRefCard listingId={pendingRef} compact />
            </div>
            <button
              type="button"
              onClick={onAskingDone}
              aria-label="Bỏ thẻ tin đăng"
              className="mt-6 w-7 h-7 shrink-0 rounded-full bg-background flex items-center justify-center hover:bg-secondary cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {send.error && <p className="px-2 text-[12px] text-[#86402F]">{getErrorMessage(send.error)}</p>}
        <div className="flex gap-2 items-end">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              typist.onInput(e.target.value);
            }}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Nhập tin nhắn…"
            className="flex-1 resize-none max-h-32 min-h-11 px-4 py-3 rounded-[22px] bg-background text-[13.5px] outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label="Gửi"
            className="w-11 h-11 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
          </button>
        </div>
        <p className={cn("px-2 text-[11px]", tooLong ? "text-[#86402F]" : "text-muted-foreground")}>
          {tooLong
            ? `Tin nhắn dài ${trimmed.length}/${MESSAGE_MAX_LENGTH} ký tự`
            : "Enter để gửi · Shift + Enter xuống dòng"}
        </p>
      </footer>
    </section>
  );
};

/** Bong bóng ba chấm nhảy kiểu Messenger/Zalo khi bên kia đang gõ */
const TypingBubble = ({ names }: { names: string[] }) => (
  <div className="flex flex-col items-start gap-1 pt-1" aria-live="polite">
    <div className="flex items-center gap-1 rounded-[18px] rounded-bl-md bg-card px-4 py-3">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
    <span className="pl-1 text-[11px] text-muted-foreground">{names.join(", ")} đang nhập…</span>
  </div>
);

/** Tin nhắn; link /properties/<id> trong tin được vẽ thành thẻ tin đăng bấm được */
const Bubble = ({ message, mine }: { message: ChatMessage; mine: boolean }) => {
  const { body, listingIds } = splitListingLinks(message.text);
  const time = new Date(message.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      {body && (
        <div
          className={cn(
            "max-w-[75%] rounded-[18px] px-3.5 py-2 text-[13.5px] leading-relaxed whitespace-pre-wrap wrap-break-word",
            mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-card text-foreground rounded-bl-md",
          )}
        >
          {body}
          {listingIds.length === 0 && (
            <span className={cn("block text-[10.5px] mt-0.5 text-right tabular-nums", mine ? "opacity-60" : "text-muted-foreground")}>
              {time}
            </span>
          )}
        </div>
      )}
      {listingIds.map((id) => (
        <div key={id} className="w-full max-w-sm">
          <ListingRefCard listingId={id} />
        </div>
      ))}
      {listingIds.length > 0 && <span className="px-1 text-[10.5px] text-muted-foreground tabular-nums">{time}</span>}
    </div>
  );
};
