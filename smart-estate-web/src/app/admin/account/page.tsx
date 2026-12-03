import type { Metadata } from "next";
import { ConsoleAccountPage } from "@/features/user/pages/ConsoleAccountPage";

export const metadata: Metadata = { title: "Tài khoản quản trị" };

export default function Page() {
  return <ConsoleAccountPage role="admin" />;
}
