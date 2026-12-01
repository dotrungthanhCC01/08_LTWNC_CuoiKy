/**
 * Ghi nhớ đơn cọc vừa mở trang payOS, để trang /payment/return và /payment/cancel biết đang chờ đơn nào.
 * Dùng localStorage (không phải sessionStorage) vì link payOS mở ở tab mới.
 * Không tin tham số trên URL payOS trả về: trạng thái thật luôn lấy từ BE (GET /deposits/mine).
 */
const KEY = "se:pendingCheckout";

export const rememberCheckout = (depositId: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ depositId, at: Date.now() }));
  } catch {
    /* trình duyệt chặn storage: trang return sẽ lấy đơn mới nhất */
  }
};

export const readCheckout = (): string | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { depositId, at } = JSON.parse(raw) as { depositId: string; at: number };
    // Link payOS sống 10 phút; quá 1 giờ coi như cũ
    return Date.now() - at < 60 * 60 * 1000 ? depositId : null;
  } catch {
    return null;
  }
};
