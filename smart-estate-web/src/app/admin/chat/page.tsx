import { Suspense } from "react";
import { AdminChatPage } from "@/features/chat/pages/AdminChatPage";

export default function Page() {
  return (
    <Suspense>
      <AdminChatPage />
    </Suspense>
  );
}
