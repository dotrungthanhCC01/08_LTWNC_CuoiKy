import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "@/features/auth/types/auth.types";
import { withRole } from "@/components/common/withRole";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/users",
}));

let currentUser: AuthUser | null = null;
vi.mock("@/features/auth/context/AuthContext", () => ({
  useAuth: () => ({ user: currentUser, isAuthenticated: currentUser !== null }),
}));
vi.mock("@/features/auth/context/AuthPromptContext", () => ({
  authHref: (page: string, next: string) => `/auth/${page}?next=${encodeURIComponent(next)}`,
}));

const asUser = (role: AuthUser["role"]): AuthUser => ({ id: "u1", name: "An", email: "an@x.vn", role });

const Dashboard = ({ title }: { title: string }) => <h1>{title}</h1>;
const AdminDashboard = withRole(Dashboard, "admin");

describe("HOC withRole + ProtectedRoute", () => {
  beforeEach(() => {
    currentUser = null;
  });

  it("đúng vai trò: hiển thị component gốc với nguyên props", () => {
    currentUser = asUser("admin");
    render(<AdminDashboard title="Bảng quản trị" />);
    expect(screen.getByRole("heading", { name: "Bảng quản trị" })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sai vai trò: không hiển thị, chuyển về trang chủ của vai trò đó", () => {
    currentUser = asUser("landlord");
    render(<AdminDashboard title="Bảng quản trị" />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/landlord");
  });

  it("chưa đăng nhập: chuyển sang đăng nhập kèm trang quay lại", () => {
    render(<AdminDashboard title="Bảng quản trị" />);
    expect(replace).toHaveBeenCalledWith("/auth/login?next=%2Fadmin%2Fusers");
  });

  it("khách có guestFallback thì ở lại trang với nội dung dành cho khách", () => {
    render(
      <ProtectedRoute allowedRole="user" guestFallback={<p>Đăng nhập để xem</p>}>
        <p>Nội dung riêng</p>
      </ProtectedRoute>,
    );
    expect(screen.getByText("Đăng nhập để xem")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung riêng")).toBeNull();
  });
});
