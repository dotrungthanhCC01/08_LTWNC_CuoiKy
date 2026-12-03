"use client";

/** Lỗi ở root layout: thay cả <html>, không có CSS toàn cục nên dùng style nội tuyến */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  console.error(error);
  return (
    <html lang="vi">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <title>Đã xảy ra lỗi | Smart Estate</title>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>Đã xảy ra lỗi</h1>
          <p style={{ color: "#71717a" }}>Ứng dụng gặp sự cố. Bạn thử tải lại trang.</p>
          <button type="button" onClick={() => retry()} style={{ padding: "10px 20px", borderRadius: 12, cursor: "pointer" }}>
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
