"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Mail, MessageSquarePlus, Phone, Search, X } from "lucide-react";
import { useAllUsers } from "@/features/admin/api/admin.api";
import { Avatar, PageHeader, panel } from "@/features/admin/components/AdminUi";
import { ChatPanel } from "@/features/chat/components/ChatPanel";
import { markChatRead, sendChatMessage, unreadOf, useChatThreads, type ChatThread, type MemberRole } from "@/features/chat/lib/chatStore";
import { cn } from "@/lib/utils";

type Filter = "all" | MemberRole;
const ROLE_LABEL: Record<MemberRole, string> = { landlord: "Chủ trọ", user: "Người thuê" };
const ROLE_TONE: Record<MemberRole, string> = {
  landlord: "bg-[#F0E5CE] text-[#765A22] dark:bg-[#352C1A] dark:text-[#DCC28E]",
  user: "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]",
};

const ago = (ms: number) => {
  const m = Math.floor((Date.now() - ms) / 60_000);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ`;
  return new Date(ms).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
};

const QUICK = [
  "Chào bạn, Smart Estate có thể hỗ trợ gì cho bạn?",
  "Mình đã kiểm tra, lệnh của bạn đang được xử lý.",
  "Bạn vui lòng kiểm tra lại số tài khoản ngân hàng đã khai báo nhé.",
];

/** Tin nhắn hỗ trợ: admin trò chuyện với chủ trọ và người thuê */
export const AdminChatPage = () => {
  const threads = useChatThreads();
  const users = useAllUsers();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  // /admin/chat?with=<userId> → mở thẳng hội thoại với người đó
  const [activeId, setActiveId] = useState<string | null>(useSearchParams().get("with"));
  const [picking, setPicking] = useState(false);

  const members = useMemo(
    () =>
      (users.data ?? [])
        .filter((u) => u.role === "TENANT" || u.role === "LANDLORD")
        .map((u) => ({
          memberId: u.id,
          memberName: u.fullName,
          memberEmail: u.email,
          memberRole: (u.role === "LANDLORD" ? "landlord" : "user") as MemberRole,
          phone: u.phone,
        })),
    [users.data],
  );
  const memberById = useMemo(() => new Map(members.map((m) => [m.memberId, m])), [members]);

  const s = q.trim().toLowerCase();
  const match = (name: string, email?: string) => !s || name.toLowerCase().includes(s) || (email ?? "").toLowerCase().includes(s);

  const list = Object.values(threads)
    .filter((t) => t.messages.length > 0)
    .filter((t) => filter === "all" || t.memberRole === filter)
    .filter((t) => match(t.memberName, t.memberEmail))
    .sort((a, b) => (b.messages.at(-1)?.at ?? 0) - (a.messages.at(-1)?.at ?? 0));

  const candidates = members.filter((m) => (filter === "all" || m.memberRole === filter) && match(m.memberName, m.memberEmail)).slice(0, 30);

  const active: ChatThread | undefined = activeId
    ? (threads[activeId] ?? (memberById.get(activeId) && { ...memberById.get(activeId)!, messages: [], adminReadAt: 0, memberReadAt: 0 }))
    : undefined;
  const activeInfo = activeId ? memberById.get(activeId) : undefined;

  // Mở hội thoại → đánh dấu đã đọc (kể cả tin đến khi đang mở)
  const lastAt = active?.messages.at(-1)?.at;
  useEffect(() => {
    if (activeId) markChatRead(activeId, "admin");
  }, [activeId, lastAt]);

  const counts = {
    all: Object.values(threads).filter((t) => t.messages.length).length,
    landlord: Object.values(threads).filter((t) => t.messages.length && t.memberRole === "landlord").length,
    user: Object.values(threads).filter((t) => t.messages.length && t.memberRole === "user").length,
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Tin nhắn" desc="Trò chuyện, hỗ trợ chủ trọ và người thuê" />

      <div className={cn(panel, "grid h-[calc(100dvh-190px)] min-h-[520px] overflow-hidden md:grid-cols-[340px_1fr]")}>
        {/* Danh sách hội thoại */}
        <aside className={cn("flex min-h-0 flex-col border-border md:border-r", active && "hidden md:flex")}>
          <div className="space-y-3 border-b border-border p-4">
            <div className="flex items-center gap-2">
              <label className="flex h-10 flex-1 items-center gap-2 rounded-full bg-secondary px-3.5">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={picking ? "Tìm người dùng…" : "Tìm hội thoại…"}
                  className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setPicking((v) => !v)}
                title={picking ? "Đóng" : "Cuộc trò chuyện mới"}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer",
                  picking ? "bg-secondary" : "bg-primary text-primary-foreground",
                )}
              >
                {picking ? <X className="h-4 w-4" /> : <MessageSquarePlus className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex gap-1.5">
              {(["all", "landlord", "user"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={cn(
                    "h-8 rounded-full px-3 text-[12px] font-medium transition-colors cursor-pointer",
                    filter === k ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent",
                  )}
                >
                  {k === "all" ? "Tất cả" : ROLE_LABEL[k]}
                  {!picking && <span className="ml-1 opacity-60 tabular-nums">{counts[k]}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {picking ? (
              <>
                <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Chọn người để nhắn</p>
                {users.isLoading ? (
                  <p className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">Đang tải danh sách…</p>
                ) : candidates.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">Không tìm thấy người dùng.</p>
                ) : (
                  candidates.map((m) => (
                    <button
                      key={m.memberId}
                      type="button"
                      onClick={() => {
                        setActiveId(m.memberId);
                        setPicking(false);
                        setQ("");
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-secondary cursor-pointer"
                    >
                      <Avatar name={m.memberName} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold">{m.memberName}</span>
                        <span className="block truncate text-[11.5px] text-muted-foreground">{m.memberEmail}</span>
                      </span>
                      <RoleChip role={m.memberRole} />
                    </button>
                  ))
                )}
              </>
            ) : list.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                <p className="text-[13px] text-muted-foreground">{s ? "Không có hội thoại phù hợp." : "Chưa có cuộc trò chuyện nào."}</p>
                <button type="button" onClick={() => setPicking(true)} className="h-9 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground cursor-pointer">
                  Nhắn cho người dùng
                </button>
              </div>
            ) : (
              list.map((t) => {
                const last = t.messages.at(-1)!;
                const unread = unreadOf(t, "admin");
                return (
                  <button
                    key={t.memberId}
                    type="button"
                    onClick={() => setActiveId(t.memberId)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors cursor-pointer",
                      activeId === t.memberId ? "bg-secondary" : "hover:bg-secondary/60",
                    )}
                  >
                    <Avatar name={t.memberName} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={cn("truncate text-[13px]", unread ? "font-bold" : "font-semibold")}>{t.memberName}</span>
                        <span className="ml-auto shrink-0 text-[10.5px] tabular-nums text-muted-foreground">{ago(last.at)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={cn("truncate text-[12px]", unread ? "font-medium text-foreground" : "text-muted-foreground")}>
                          {last.from === "admin" && "Bạn: "}
                          {last.text}
                        </span>
                        {unread > 0 ? (
                          <span className="ml-auto min-w-5 shrink-0 rounded-full bg-[#C9A253] px-1.5 text-center text-[10.5px] font-bold leading-5 text-[#121212] tabular-nums">
                            {unread}
                          </span>
                        ) : (
                          <span className="ml-auto shrink-0">
                            <RoleChip role={t.memberRole} small />
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Khung chat */}
        <section className={cn("min-h-0", !active && "hidden md:block")}>
          {active ? (
            <ChatPanel
              variant="console"
              mySide="admin"
              messages={active.messages}
              seenAt={active.memberReadAt}
              theirAvatar={<Avatar name={active.memberName} className="h-8 w-8 text-[11px]" />}
              quickReplies={QUICK}
              emptyText={`Gửi lời chào tới ${active.memberName} để bắt đầu.`}
              onSend={(text) => sendChatMessage(active, "admin", text)}
              header={
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setActiveId(null)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary md:hidden cursor-pointer" aria-label="Quay lại">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Avatar name={active.memberName} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-[14.5px] font-semibold">
                      {active.memberName} <RoleChip role={active.memberRole} small />
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-[11.5px] text-muted-foreground">
                      {active.memberEmail && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {active.memberEmail}
                        </span>
                      )}
                      {activeInfo?.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {activeInfo.phone}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              }
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                <MessageSquarePlus className="h-7 w-7" />
              </span>
              <p className="text-[15px] font-semibold">Chọn một cuộc trò chuyện</p>
              <p className="max-w-xs text-[12.5px] text-muted-foreground">Chọn hội thoại bên trái, hoặc bấm nút nhắn mới để liên hệ chủ trọ / người thuê.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const RoleChip = ({ role, small }: { role: MemberRole; small?: boolean }) => (
  <span className={cn("shrink-0 rounded-full font-semibold", small ? "px-2 py-px text-[10px]" : "px-2.5 py-0.5 text-[10.5px]", ROLE_TONE[role])}>
    {ROLE_LABEL[role]}
  </span>
);
