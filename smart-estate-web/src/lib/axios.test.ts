import { describe, expect, it } from "vitest";
import { ApiError, getErrorMessage, getErrorParts } from "@/lib/axios";

describe("định dạng lỗi API thống nhất", () => {
  it("lỗi VALIDATION_FAILED liệt kê lý do từng trường, dịch thông báo class-validator", () => {
    const err = new ApiError("Dữ liệu không hợp lệ", "VALIDATION_FAILED", 400, [
      { field: "email", errors: ["email must be an email"] },
      { field: "password", errors: ["password must be longer than or equal to 8 characters"] },
    ]);
    expect(getErrorParts(err)).toEqual({
      title: "Dữ liệu không hợp lệ",
      description: "Email: không đúng định dạng email · Mật khẩu: cần tối thiểu 8 ký tự",
    });
  });

  it("lỗi thường chỉ có tiêu đề; lỗi không rõ kiểu có câu mặc định", () => {
    expect(getErrorMessage(new ApiError("Không có quyền", "FORBIDDEN", 403))).toBe("Không có quyền");
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage("??")).toBe("Đã xảy ra lỗi");
  });
});
