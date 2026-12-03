import type { Metadata } from "next";
import { FavoritesPage } from "@/features/favorites/pages/FavoritesPage";

export const metadata: Metadata = { title: "BĐS yêu thích", robots: { index: false, follow: false } };

export default function Page() {
  return <FavoritesPage />;
}
