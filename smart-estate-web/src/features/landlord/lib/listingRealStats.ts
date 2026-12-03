import type { Viewing } from "@/features/rental/api/rental.api";
import type { AnalyticsPeriod, MetricPair } from "@/features/landlord/lib/listingAnalytics";

/**
 * Thống kê THẬT của một tin, tính từ lịch xem (`GET /viewings/mine`) của chủ trọ, lọc theo tin và theo kỳ (tuần: 7 ngày, tháng: 30 ngày, năm: 12 tháng gần nhất) so với kỳ liền trước.
 * Lượt yêu thích, lượt click: BE chưa có API đếm theo tin → không hiện.
 */
export interface ListingRealStats {
  viewings: MetricPair;
  confirmedViewings: MetricPair;
  /** Lượt đặt lịch xem theo từng mốc trong kỳ */
  series: { label: string; viewings: number }[];
}

const DAY = 24 * 3600 * 1000;
const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const CONFIRMED_LIKE = new Set(["CONFIRMED", "CANCEL_REQUESTED"]);

export const getListingRealStats = (
  listingId: string,
  period: AnalyticsPeriod,
  viewings: Viewing[],
  now = new Date(),
): ListingRealStats => {
  const v = viewings.filter((x) => x.listingId === listingId);

  // Cửa sổ kỳ này [start, end) và kỳ trước [prevStart, start)
  const end = now.getTime();
  let start: number;
  let prevStart: number;
  if (period === "year") {
    const s = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    start = s.getTime();
    prevStart = new Date(s.getFullYear() - 1, s.getMonth(), 1).getTime();
  } else {
    const days = period === "week" ? 7 : 30;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    start = today - (days - 1) * DAY;
    prevStart = start - days * DAY;
  }
  const pair = <T>(list: T[], at: (x: T) => string | null): MetricPair => {
    let current = 0;
    let previous = 0;
    for (const x of list) {
      const iso = at(x);
      if (!iso) continue;
      const t = new Date(iso).getTime();
      if (t >= start && t < end + 1) current++;
      else if (t >= prevStart && t < start) previous++;
    }
    return { current, previous };
  };

  // Mốc biểu đồ
  const buckets: { label: string; from: number; to: number }[] = [];
  if (period === "year") {
    for (let i = 11; i >= 0; i--) {
      const s = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const e = new Date(s.getFullYear(), s.getMonth() + 1, 1);
      buckets.push({ label: `Th${s.getMonth() + 1}`, from: s.getTime(), to: e.getTime() });
    }
  } else {
    const days = period === "week" ? 7 : 30;
    for (let i = 0; i < days; i++) {
      const from = start + i * DAY;
      const day = new Date(from);
      buckets.push({
        label: period === "week" ? WEEKDAYS[day.getDay()] : `${day.getDate()}/${day.getMonth() + 1}`,
        from,
        to: from + DAY,
      });
    }
  }
  const series = buckets.map((b) => ({
    label: b.label,
    viewings: v.filter((x) => {
      const t = new Date(x.createdAt).getTime();
      return t >= b.from && t < b.to;
    }).length,
  }));

  return {
    viewings: pair(v, (x) => x.createdAt),
    confirmedViewings: pair(
      v.filter((x) => CONFIRMED_LIKE.has(x.status)),
      (x) => x.confirmedAt ?? x.createdAt,
    ),
    series,
  };
};
