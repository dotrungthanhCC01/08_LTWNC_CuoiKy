import { useEffect, useState } from 'react';

// Số giây còn lại tới mốc `until` (chuỗi ISO), cập nhật mỗi giây, không âm.
// Tính lại từ mốc mỗi lần (không trừ dần) → app chạy nền rồi quay lại vẫn đúng giờ.
//   const left = useCountdown(deposit.expiresAt);
export const useCountdown = (until?: string | null) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until]);

  return until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 1000)) : 0;
};
