import { describe, expect, it } from "vitest";
import { bankBin, buildVietQr, transferNote } from "@/features/payments/lib/vietqr";

describe("VietQR (EMVCo)", () => {
  it("tra mã BIN theo tên ngân hàng, không phân biệt hoa thường", () => {
    expect(bankBin(" Vietcombank ")).toBe("970436");
    expect(bankBin("MB Bank")).toBe("970422");
    expect(bankBin("Ngân hàng lạ")).toBeNull();
  });

  it("nội dung chuyển khoản bỏ dấu, bỏ ký tự đặc biệt, tối đa 50 ký tự", () => {
    expect(transferNote("Đặt cọc #AB12 — phòng Đống Đa!")).toBe("Dat coc AB12 phong Dong Da");
    expect(transferNote("x".repeat(80))).toHaveLength(50);
  });

  it("dựng chuỗi QR đúng cấu trúc TLV và kết thúc bằng CRC 4 ký tự hex", () => {
    const qr = buildVietQr({ bankName: "Vietcombank", accountNumber: "0011 0022", amountVnd: 1_500_000, note: "Rut tien" });
    expect(qr).not.toBeNull();
    expect(qr!.startsWith("000201010212")).toBe(true);
    expect(qr).toContain("0006970436"); // BIN ngân hàng
    expect(qr).toContain("010800110022"); // số tài khoản đã bỏ khoảng trắng
    expect(qr).toContain("54071500000"); // số tiền
    expect(qr).toMatch(/6304[0-9A-F]{4}$/);
    expect(buildVietQr({ bankName: "??", accountNumber: "1", amountVnd: 1, note: "" })).toBeNull();
  });
});
