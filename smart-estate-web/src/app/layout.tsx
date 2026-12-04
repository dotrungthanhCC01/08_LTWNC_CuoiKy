import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Providers } from "./providers";

// Import Leaflet CSS toàn cục cho bản đồ
import "leaflet/dist/leaflet.css";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Smart Estate — Mua bán, cho thuê bất động sản", template: "%s | Smart Estate" },
  description:
    "Smart Estate: tìm phòng trọ, căn hộ, nhà cho thuê và mua bán; đặt lịch xem nhà, đặt cọc an toàn qua ví trung gian, nhắn tin với chủ nhà.",
  applicationName: "Smart Estate",
  openGraph: { type: "website", locale: "vi_VN", siteName: "Smart Estate" },
  // Favicon: src/app/icon.svg (quy ước của Next, link có mã băm nên trình duyệt không giữ favicon cũ trong cache)
};

export default function RootLayout({ children, seo }: { children: ReactNode; seo: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        {/* Slot @seo: dữ liệu có cấu trúc (JSON-LD) render ở server, ngoài Providers vốn chỉ chạy ở client */}
        {seo}
        <Suspense>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
