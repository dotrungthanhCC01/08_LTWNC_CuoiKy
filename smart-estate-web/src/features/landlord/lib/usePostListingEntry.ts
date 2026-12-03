"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authHref } from "@/features/auth/context/AuthPromptContext";
import { toast } from "@/lib/toast";

const POST_HREF = "/landlord/post";

/**
 * Nút "Đăng tin" ở trang người dùng: chỉ chủ trọ được vào form đăng tin (/landlord/post).
 * - Chủ trọ → mở form.
 * - Chưa đăng nhập → toast nhắc, kèm nút "Đăng nhập" (đăng nhập xong quay lại form).
 * - Người thuê / quản trị viên → toast nhắc dùng tài khoản chủ trọ, ở lại trang.
 */
export const usePostListingEntry = () => {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  return () => {
    if (isAuthenticated && user?.role === "landlord") {
      router.push(POST_HREF);
      return;
    }
    if (!isAuthenticated) {
      toast.warning("Bạn phải đăng nhập tài khoản với vai trò chủ trọ", {
        description: "Đăng nhập bằng tài khoản chủ trọ để đăng tin bất động sản.",
        action: { label: "Đăng nhập", onClick: () => router.push(authHref("login", POST_HREF)) },
      });
      return;
    }
    toast.warning("Bạn phải đăng nhập tài khoản với vai trò chủ trọ", {
      description: "Tài khoản hiện tại không phải chủ trọ. Đăng xuất rồi đăng nhập bằng tài khoản chủ trọ để đăng tin.",
    });
  };
};
