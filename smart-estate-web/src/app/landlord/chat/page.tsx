import { Suspense } from "react";
import { ChatPage } from "@/features/chat/pages/ChatPage";

// ChatPage đọc ?c= bằng useSearchParams → bọc Suspense (Next.js 16)
export default function Page() {
  return (
    <Suspense>
      <ChatPage variant="landlord" />
    </Suspense>
  );
}
