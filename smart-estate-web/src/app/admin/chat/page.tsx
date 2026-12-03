import { Suspense } from "react";
import { ChatPage } from "@/features/chat/pages/ChatPage";

// Hộp thư hỗ trợ của quản trị viên (hội thoại SUPPORT). ChatPage dùng useSearchParams → bọc Suspense
export default function Page() {
  return (
    <Suspense>
      <ChatPage variant="admin" />
    </Suspense>
  );
}
