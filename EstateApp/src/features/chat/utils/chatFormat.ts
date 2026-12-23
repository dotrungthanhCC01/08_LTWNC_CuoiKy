import { Conversation } from '../types/chat.types';

// ── Thẻ tin đăng trong tin nhắn (giữ đúng quy ước của web để 2 bên đọc được của nhau) ──
// Mỗi cặp người thuê – chủ trọ chỉ có 1 hội thoại; phòng đang hỏi được nhắc bằng 1 dòng link
// "/properties/<id>" trong tin nhắn, app/web vẽ dòng đó thành thẻ tin đăng.
// Web: smart-estate-web/src/features/chat/lib/listingRef.ts
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const LINK_LINE = new RegExp(`^\\s*(?:https?://[^\\s/]+)?/properties/(${UUID})/?\\s*$`, 'i');
const LINK_ANYWHERE = new RegExp(`(?:https?://[^\\s/]+)?/properties/(${UUID})`, 'gi');

// Các id tin đăng được nhắc trong tin, theo thứ tự, không trùng
export const listingIdsIn = (text: string): string[] => [
  ...new Set([...text.matchAll(LINK_ANYWHERE)].map(m => m[1].toLowerCase())),
];

// Tách phần chữ (bỏ các dòng chỉ có link) và danh sách id tin đăng để vẽ thẻ
export const splitListingLinks = (text: string) => ({
  body: text
    .split('\n')
    .filter(line => !LINK_LINE.test(line))
    .join('\n')
    .trim(),
  listingIds: listingIdsIn(text),
});

// Xem trước ở danh sách hội thoại: tin chỉ có link thì ghi "Tin đăng"
export const previewText = (preview: string) => {
  const { body, listingIds } = splitListingLinks(preview);
  return body || (listingIds.length ? '🏠 Tin đăng' : preview);
};

// Tin app tự gửi kèm khi người thuê hỏi về 1 phòng (giống hệt web)
export const listingRefMessage = (listingId: string, title?: string) =>
  `${title ? `Hỏi về tin: ${title}` : 'Hỏi về tin đăng này'}\n/properties/${listingId}`;

// ── Hiển thị ──
const pad = (n: number) => String(n).padStart(2, '0');
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const yesterdayOf = (d: Date) => {
  const y = new Date(d);
  y.setDate(y.getDate() - 1);
  return y;
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map(w => w[0]?.toUpperCase())
    .join('') || '?';

// Giờ "20:31"
export const clock = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Cột thời gian ở danh sách hội thoại: hôm nay "20:31", hôm qua "Hôm qua", còn lại "08/12"
export const listTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (sameDay(d, now)) return clock(iso);
  if (sameDay(d, yesterdayOf(now))) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

// Dải ngăn ngày trong khung chat
export const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  if (sameDay(d, now)) return 'Hôm nay';
  if (sameDay(d, yesterdayOf(now))) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

// Tên hội thoại theo góc nhìn người đang xem
export const titleOf = (c: Conversation, meId: string | undefined) => {
  if (c.type === 'SUPPORT') return 'Hỗ trợ SmartEstate';
  const others = c.participants.filter(p => p.userId !== meId);
  return others.map(p => p.fullName).join(', ') || 'Hội thoại';
};

export const partnerOf = (c: Conversation, meId: string | undefined) =>
  c.type === 'SUPPORT' ? undefined : c.participants.find(p => p.userId !== meId);

export const isPartnerOnline = (c: Conversation, meId: string | undefined) =>
  c.participants.some(p => p.userId !== meId && p.online);
