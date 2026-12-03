import { describe, expect, it } from "vitest";
import { DEPOSIT_STATUS, ownerShareAfterRefund, refundShare, shortId, TX_TYPE } from "@/features/rental/lib/labels";

describe("quy tắc tiền cọc", () => {
  it("hoàn cọc: người thuê nhận 70% làm tròn xuống, chủ trọ giữ phần còn lại", () => {
    expect(refundShare(1_000_000)).toBe(700_000);
    expect(refundShare(999_999)).toBe(699_999);
    expect(refundShare(999_999) + ownerShareAfterRefund(999_999)).toBe(999_999);
    expect(refundShare(0)).toBe(0);
  });

  it("mã đối chiếu là 8 ký tự đầu viết hoa; mọi trạng thái cọc đều có nhãn", () => {
    expect(shortId("ab12cd34-ef56")).toBe("AB12CD34");
    expect(Object.values(DEPOSIT_STATUS).every((s) => s.label.length > 0)).toBe(true);
    expect(TX_TYPE.REFUND_OUT.sign).toBe(-1);
  });
});
