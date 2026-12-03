import { redirect } from "next/navigation";

// Đường dẫn cũ của trang chat, giữ lại để link cũ không hỏng
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const c = typeof sp.c === "string" ? `?c=${encodeURIComponent(sp.c)}` : "";
  redirect(`/admin/chat${c}`);
}
