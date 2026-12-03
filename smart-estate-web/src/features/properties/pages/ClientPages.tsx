"use client";

import dynamic from "next/dynamic";

/**
 * Code-splitting: hai trang BĐS dùng Leaflet (truy cập `window` ngay khi import) nên tải động, chỉ render ở client.
 * Tách ra file riêng để page.tsx là Server Component, khai báo được metadata / JSON-LD / ISR.
 */
export const PropertyListClient = dynamic(
  () => import("@/features/properties/pages/PropertyListPage").then((m) => m.PropertyListPage),
  { ssr: false },
);

export const PropertyDetailClient = dynamic(
  () => import("@/features/properties/pages/PropertyDetailPage").then((m) => m.PropertyDetailPage),
  { ssr: false },
);
