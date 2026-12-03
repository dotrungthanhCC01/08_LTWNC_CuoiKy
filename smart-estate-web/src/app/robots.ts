import type { MetadataRoute } from "next";
import { SITE_URL } from "@/features/properties/api/listing.server";

/** /robots.txt: cho bot đọc trang công khai, chặn khu riêng sau đăng nhập */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/landlord",
        "/account",
        "/chat",
        "/messages",
        "/payment",
        "/my-properties",
        "/notifications",
        "/favorites",
        "/auth",
        "/reset-password",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
