import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatPage } from "@/features/chat/pages/ChatPage";

export const metadata: Metadata = { title: "Tin nhắn", robots: { index: false, follow: false } };

// ChatPage đọc ?c= bằng useSearchParams → bọc Suspense (Next.js 16)
export default function Page() {
  return (
    <Suspense>
      <ChatPage variant="user" />
    </Suspense>
  );
}
