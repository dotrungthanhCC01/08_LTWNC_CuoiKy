"use client";

import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { LoginRequiredView } from "@/components/common/LoginRequiredView";

// Tin nhắn: khách thấy lời mời đăng nhập ngay trong trang (không bị chuyển hướng)
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute
      guestFallback={
        <LoginRequiredView
          icon={MessageCircle}
          title="Tin nhắn"
          description="Đăng nhập để nhắn tin trực tiếp với chủ trọ và bộ phận hỗ trợ."
        />
      }
    >
      {children}
    </ProtectedRoute>
  );
}
