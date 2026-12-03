import type { Metadata } from "next";
import { AppHomePage } from "@/views/AppHomePage";

export const metadata: Metadata = { title: "Trang chủ" };

export default function Page() {
  return <AppHomePage />;
}
