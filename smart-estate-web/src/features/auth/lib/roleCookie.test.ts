import { describe, expect, it } from "vitest";
import { ROLE_COOKIE, writeRoleCookie } from "@/features/auth/lib/roleCookie";

describe("cookie vai trò cho proxy.ts", () => {
  it("đăng nhập ghi vai trò, đăng xuất xoá cookie", () => {
    writeRoleCookie("landlord");
    expect(document.cookie).toContain(`${ROLE_COOKIE}=landlord`);
    writeRoleCookie(null);
    expect(document.cookie).not.toContain(`${ROLE_COOKIE}=`);
  });
});
