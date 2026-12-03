import type { Metadata } from "next";
import { PropertyListClient } from "@/features/properties/pages/ClientPages";

/**
 * Kết quả tìm kiếm: CSR — bộ lọc nằm trên URL (?type=&cityId=…) và đổi liên tục theo thao tác người dùng.
 * canonical trỏ về /properties để các biến thể ?sort=, ?page= không bị tính là nội dung trùng.
 */
export const metadata: Metadata = {
  title: "Tìm bất động sản mua bán, cho thuê",
  description: "Tìm nhà, căn hộ, phòng trọ cho thuê và mua bán theo khu vực, giá, diện tích, tiện ích; xem trên bản đồ.",
  alternates: { canonical: "/properties" },
};

export default function Page() {
  return <PropertyListClient />;
}
