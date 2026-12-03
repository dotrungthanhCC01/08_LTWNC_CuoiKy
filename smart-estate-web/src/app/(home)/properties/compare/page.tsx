import type { Metadata } from "next";
import { PropertyComparePage } from "@/features/properties/pages/PropertyComparePage";

export const metadata: Metadata = { title: "So sánh bất động sản" };

export default function Page() {
  return <PropertyComparePage />;
}
