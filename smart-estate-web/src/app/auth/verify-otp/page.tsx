import type { Metadata } from "next";
import { VerifyOtpPage } from "@/features/auth/pages/VerifyOtpPage";

export const metadata: Metadata = { title: "Xác minh email" };

export default function Page() {
  return <VerifyOtpPage />;
}
