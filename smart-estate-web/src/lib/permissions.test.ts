import { describe, expect, it } from "vitest";
import { can, isUserRole, PERMISSIONS, requiredActionFor, ROLE_HOME } from "@/lib/permissions";

describe("ma trận phân quyền can(role, action)", () => {
  it("khách chỉ được xem tin", () => {
    expect(can("guest", "listing:read")).toBe(true);
    expect(can("guest", "deposit:create")).toBe(false);
    expect(can("guest", "chat:use")).toBe(false);
  });

  it("người thuê đặt cọc được nhưng không đăng tin, không duyệt tin", () => {
    expect(can("user", "deposit:create")).toBe(true);
    expect(can("user", "listing:write")).toBe(false);
    expect(can("user", "listing:approve")).toBe(false);
  });

  it("chủ nhà đăng tin được, không vào khu quản trị", () => {
    expect(can("landlord", "listing:write")).toBe(true);
    expect(can("landlord", "area:landlord")).toBe(true);
    expect(can("landlord", "area:admin")).toBe(false);
  });

  it("chỉ admin duyệt tin và quản lý người dùng", () => {
    const roles = Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[];
    expect(roles.filter((r) => can(r, "listing:approve"))).toEqual(["admin"]);
    expect(roles.filter((r) => can(r, "user:manage"))).toEqual(["admin"]);
  });
});

describe("requiredActionFor", () => {
  it("trả về quyền theo khu vực của đường dẫn", () => {
    expect(requiredActionFor("/admin")).toBe("area:admin");
    expect(requiredActionFor("/admin/users")).toBe("area:admin");
    expect(requiredActionFor("/landlord/post")).toBe("area:landlord");
  });

  it("trang công khai không cần quyền, không nhầm tiền tố giống nhau", () => {
    expect(requiredActionFor("/properties/123")).toBeNull();
    expect(requiredActionFor("/administrator")).toBeNull();
  });
});

describe("isUserRole", () => {
  it("chỉ nhận đúng 3 vai trò của hệ thống", () => {
    expect(isUserRole("admin")).toBe(true);
    expect(isUserRole("guest")).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
    expect(Object.keys(ROLE_HOME)).toEqual(["user", "landlord", "admin"]);
  });
});
