import { redirect } from "next/navigation";

/**
 * Link trong email đặt lại mật khẩu của BE trỏ tới /reset-password?token=…
 * (PASSWORD_RESET_URL của identity-service) → chuyển sang trang thật trong khu /auth.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const t = Array.isArray(token) ? token[0] : token;
  redirect(t ? `/auth/reset-password?token=${encodeURIComponent(t)}` : "/auth/reset-password");
}
