/** Nhãn kỳ thống kê (Tuần / Tháng / Năm) và so sánh kỳ trước — dùng cho thống kê thật ở listingRealStats.ts */

export type AnalyticsPeriod = "week" | "month" | "year";

export const PERIOD_LABEL: Record<AnalyticsPeriod, string> = { week: "Tuần", month: "Tháng", year: "Năm" };
export const PREVIOUS_LABEL: Record<AnalyticsPeriod, string> = {
  week: "tuần trước",
  month: "tháng trước",
  year: "năm trước",
};

export interface MetricPair {
  current: number;
  previous: number;
}


/** % thay đổi so với kỳ trước (làm tròn); null nếu kỳ trước = 0 */
export const changePct = ({ current, previous }: MetricPair) =>
  previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
