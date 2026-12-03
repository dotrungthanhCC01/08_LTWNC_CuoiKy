import type { Metadata } from "next";
import { MyPropertiesPage } from "@/features/user/pages/MyPropertiesPage";

export const metadata: Metadata = { title: "BĐS của tôi", robots: { index: false, follow: false } };

export default function Page() {
  return <MyPropertiesPage />;
}
