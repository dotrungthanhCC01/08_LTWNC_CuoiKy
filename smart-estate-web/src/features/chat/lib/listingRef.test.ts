import { describe, expect, it } from "vitest";
import { listingIdsIn, listingRefMessage, previewText, splitListingLinks } from "@/features/chat/lib/listingRef";

const ID = "c4cabbd7-6ba8-4693-8312-859fb576356c";

describe("thẻ tin đăng trong chat", () => {
  it("tin nhắn hỏi phòng tách được phần chữ và id tin đăng", () => {
    const msg = listingRefMessage(ID, "Phòng gác xép");
    expect(splitListingLinks(msg)).toEqual({ body: "Hỏi về tin: Phòng gác xép", listingIds: [ID] });
  });

  it("nhận cả link đầy đủ, bỏ trùng, không phân biệt hoa thường", () => {
    const text = `xem https://site.vn/properties/${ID.toUpperCase()} và /properties/${ID}`;
    expect(listingIdsIn(text)).toEqual([ID]);
  });

  it("xem trước hội thoại: tin chỉ có link thì ghi Tin đăng", () => {
    expect(previewText(`/properties/${ID}`)).toBe("🏠 Tin đăng");
    expect(previewText("Chào bạn")).toBe("Chào bạn");
  });
});
