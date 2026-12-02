"use client";

import { useSyncExternalStore } from "react";

/**
 * Tin nhắn hỗ trợ giữa quản trị viên và từng thành viên (chủ trọ / người thuê).
 * BE chưa có chat service nên hội thoại lưu ở trình duyệt và đồng bộ giữa các tab qua sự kiện `storage`
 * (mở tab admin và tab chủ trọ cạnh nhau là thấy tin nhắn đến ngay).
 * Khi BE có API: thay phần đọc/ghi trong file này, giao diện giữ nguyên.
 */
export type MemberRole = "landlord" | "user";
export type ChatSide = "admin" | "member";

export type ChatMessage = { id: string; from: ChatSide; text: string; at: number };
export type ChatThread = {
  memberId: string;
  memberName: string;
  memberRole: MemberRole;
  memberEmail?: string;
  messages: ChatMessage[];
  /** Mốc đã đọc của mỗi bên (ms) */
  adminReadAt: number;
  memberReadAt: number;
};
type State = Record<string, ChatThread>;

const KEY = "se:chat:v1";
const EMPTY: State = {};
let cache: State | null = null;
const listeners = new Set<() => void>();

const load = (): State => {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") as State;
  } catch {
    cache = {};
  }
  return cache;
};

const emit = () => listeners.forEach((l) => l());

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null; // tab khác vừa ghi → đọc lại
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

const write = (updater: (s: State) => State) => {
  cache = updater(load());
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* trình duyệt chặn lưu trữ → chỉ giữ trong bộ nhớ */
  }
  emit();
};

export const useChatThreads = () => useSyncExternalStore(subscribe, load, () => EMPTY);

type MemberInfo = Pick<ChatThread, "memberId" | "memberName" | "memberRole" | "memberEmail">;

const ensure = (s: State, m: MemberInfo): ChatThread =>
  s[m.memberId] ?? { ...m, messages: [], adminReadAt: 0, memberReadAt: 0 };

export const sendChatMessage = (member: MemberInfo, from: ChatSide, text: string) => {
  const body = text.trim();
  if (!body) return;
  const at = Date.now();
  write((s) => {
    const t = ensure(s, member);
    return {
      ...s,
      [member.memberId]: {
        ...t,
        // Cập nhật tên/email mới nhất của thành viên
        memberName: member.memberName || t.memberName,
        memberEmail: member.memberEmail ?? t.memberEmail,
        messages: [...t.messages, { id: `${at}-${Math.random().toString(36).slice(2, 8)}`, from, text: body, at }],
        ...(from === "admin" ? { adminReadAt: at } : { memberReadAt: at }),
      },
    };
  });
};

export const markChatRead = (memberId: string, side: ChatSide) => {
  const t = load()[memberId];
  if (!t) return;
  const last = t.messages.at(-1)?.at ?? 0;
  const readAt = side === "admin" ? t.adminReadAt : t.memberReadAt;
  if (last <= readAt) return;
  write((s) => ({ ...s, [memberId]: { ...s[memberId], [side === "admin" ? "adminReadAt" : "memberReadAt"]: Date.now() } }));
};

/** Số tin chưa đọc của một bên trong một hội thoại */
export const unreadOf = (t: ChatThread | undefined, side: ChatSide) => {
  if (!t) return 0;
  const readAt = side === "admin" ? t.adminReadAt : t.memberReadAt;
  return t.messages.filter((m) => m.from !== side && m.at > readAt).length;
};

/** Tổng tin chưa đọc: admin → mọi hội thoại; thành viên → hội thoại của mình */
export const useChatUnread = (side: ChatSide, memberId?: string) => {
  const threads = useChatThreads();
  if (side === "member") return unreadOf(memberId ? threads[memberId] : undefined, "member");
  return Object.values(threads).reduce((n, t) => n + unreadOf(t, "admin"), 0);
};
