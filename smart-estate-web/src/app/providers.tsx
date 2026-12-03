"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient, watchExpiredSignedImages } from "@/lib/react-query";
import { ThemeProvider } from "@/store/theme.context";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { AuthPromptProvider } from "@/features/auth/context/AuthPromptContext";
import { FavoritesProvider } from "@/features/favorites/context/FavoritesContext";
import { ChatSocketProvider } from "@/features/chat/context/ChatSocketProvider";
import { Toaster } from "@/components/common/Toaster";
import { GlobalTooltip } from "@/components/common/GlobalTooltip";

const subscribe = () => () => {};

/**
 * Providers toàn cục (thay cho App.tsx của Vite).
 * Các context đọc localStorage/window ngay khi khởi tạo state, nên chỉ render
 * ở client (giữ nguyên hành vi SPA như bản Vite).
 */
export function Providers({ children }: { children: ReactNode }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  useEffect(watchExpiredSignedImages, []);
  if (!isClient) return null;

  return (
    // QueryClientProvider ngoài cùng: các provider bên trong (yêu thích, bảo trì…) gọi API bằng React Query
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <AuthPromptProvider>
            <FavoritesProvider>
              <ChatSocketProvider>{children}</ChatSocketProvider>
              <Toaster />
              <GlobalTooltip />
            </FavoritesProvider>
          </AuthPromptProvider>
        </AuthProvider>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
