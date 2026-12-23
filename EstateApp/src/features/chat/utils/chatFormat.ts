import { Conversation } from '../types/chat.types';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const LINK_LINE = new RegExp(`^\\s*(?:https?://[^\\s/]+)?/properties/(${UUID})/?\\s*$`, 'i');
const LINK_ANYWHERE = new RegExp(`(?:https?://[^\\s/]+)?/properties/(${UUID})`, 'gi');

export const listingIdsIn = (text: string): string[] => [
  ...new Set([...text.matchAll(LINK_ANYWHERE)].map(m => m[1].toLowerCase())),
];

export const splitListingLinks = (text: string) => ({
  body: text
    .split('\n')
    .filter(line => !LINK_LINE.test(line))
    .join('\n')
    .trim(),
  listingIds: listingIdsIn(text),
});

export const previewText = (preview: string) => {
  const { body, listingIds } = splitListingLinks(preview);
  return body || (listingIds.length ? '🏠 Tin đăng' : preview);
};

export const listingRefMessage = (listingId: string, title?: string) =>
  `${title ? `Hỏi về tin: ${title}` : 'Hỏi về tin đăng này'}\n/properties/${listingId}`;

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

export const clock = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const listTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (sameDay(d, now)) return clock(iso);
  if (sameDay(d, yesterdayOf(now))) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

export const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  if (sameDay(d, now)) return 'Hôm nay';
  if (sameDay(d, yesterdayOf(now))) return 'Hôm qua';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export const titleOf = (c: Conversation, meId: string | undefined) => {
  if (c.type === 'SUPPORT') return 'Hỗ trợ SmartEstate';
  const others = c.participants.filter(p => p.userId !== meId);
  return others.map(p => p.fullName).join(', ') || 'Hội thoại';
};

export const isPartnerOnline = (c: Conversation, meId: string | undefined) =>
  c.participants.some(p => p.userId !== meId && p.online);
