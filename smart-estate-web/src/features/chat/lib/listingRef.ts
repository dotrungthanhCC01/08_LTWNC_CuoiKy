/**
 * Thẻ tin đăng trong chat: mỗi cặp người thuê – chủ trọ chỉ một hội thoại (web mở hội thoại không kèm listingId),
 * phòng đang hỏi được nhắc bằng một tin nhắn có link `/properties/<id>`; web vẽ link đó thành thẻ tin đăng.
 * Link là chữ thường trong tin nhắn nên BE không phải đổi gì, client khác vẫn đọc được.
 */
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
// Dòng chỉ gồm link tin đăng (tương đối hoặc đầy đủ http(s)://host/properties/<id>)
const LINK_LINE = new RegExp(`^\\s*(?:https?://[^\\s/]+)?/properties/(${UUID})/?\\s*$`, "i");
const LINK_ANYWHERE = new RegExp(`(?:https?://[^\\s/]+)?/properties/(${UUID})`, "gi");

/** Các id tin đăng được nhắc trong tin nhắn, theo thứ tự xuất hiện, không trùng. */
export const listingIdsIn = (text: string): string[] => [
  ...new Set([...text.matchAll(LINK_ANYWHERE)].map((m) => m[1].toLowerCase())),
];

/** Tách tin nhắn thành phần chữ (bỏ các dòng chỉ có link) và danh sách id tin đăng để vẽ thẻ. */
export const splitListingLinks = (text: string): { body: string; listingIds: string[] } => {
  const body = text
    .split("\n")
    .filter((line) => !LINK_LINE.test(line))
    .join("\n")
    .trim();
  return { body, listingIds: listingIdsIn(text) };
};

/** Xem trước ở danh sách hội thoại: bỏ link, chỉ còn chữ; tin chỉ có link thì ghi "Tin đăng". */
export const previewText = (preview: string): string => {
  const { body, listingIds } = splitListingLinks(preview);
  return body || (listingIds.length ? "🏠 Tin đăng" : preview);
};

/** Nội dung tin nhắn web tự gửi khi người thuê hỏi về một phòng. */
export const listingRefMessage = (listingId: string, title?: string) =>
  `${title ? `Hỏi về tin: ${title}` : "Hỏi về tin đăng này"}\n/properties/${listingId}`;
