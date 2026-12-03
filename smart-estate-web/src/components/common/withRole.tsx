import type { ComponentType } from "react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import type { UserRole } from "@/features/auth/types/auth.types";

/**
 * HOC (Higher-Order Component): bọc một component bằng lớp kiểm tra đăng nhập + vai trò.
 *
 * Vì sao chọn HOC: cùng một logic bảo vệ phải áp lên NHIỀU khung trang khác nhau (AdminLayout, LandlordLayout…)
 * mà không muốn sửa từng component; HOC giữ nguyên kiểu Props gốc nhờ generic `P` và trả về component mới
 * dùng y như component cũ. Chỉ bọc 1 lớp nên không gặp "wrapper hell".
 *
 * Không đặt "use client" để dùng được ngay trong layout.tsx (Server Component); phần kiểm tra chạy ở ProtectedRoute (client).
 */
export function withRole<P extends object>(Component: ComponentType<P>, role: UserRole) {
  function WithRole(props: P) {
    return (
      <ProtectedRoute allowedRole={role}>
        <Component {...props} />
      </ProtectedRoute>
    );
  }
  // Không đọc Component.name: trong Server Component, Component là client reference, không được truy cập thuộc tính
  WithRole.displayName = `withRole(${role})`;
  return WithRole;
}
