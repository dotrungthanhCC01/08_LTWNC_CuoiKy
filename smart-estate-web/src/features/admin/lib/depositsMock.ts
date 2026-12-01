/**
 * ⚠ DỮ LIỆU MẪU — Quản lý đặt cọc phía admin.
 *
 * BE (rental, payment) chưa có API admin cho đơn đặt cọc, yêu cầu hoàn và lệnh rút. Mô hình bám theo
 * báo cáo thiết kế (Bảng 3.4, Hình 3.3–3.6): PENDING_PAYMENT → PAID → (REFUND_REQUESTED → REFUNDED)
 * hoặc (RELEASED → WITHDRAWN); EXPIRED khi hết 10 phút giữ chỗ. Bàn giao của admin và xác nhận của chủ
 * trọ là MỐC THỜI GIAN trên đơn, không phải trạng thái. Lưu ở localStorage để thao tác có hiệu lực.
 * Khi BE có API: thay phần `depositsStore` + các hàm hành động bằng lời gọi API, giữ nguyên kiểu dữ liệu.
 */
import { createLocalStore } from "./localStore";

export type DepositStatus = "PENDING_PAYMENT" | "PAID" | "REFUND_REQUESTED" | "RELEASED" | "REFUNDED" | "WITHDRAWN" | "EXPIRED";
export type RefundStatus = "PENDING_ADMIN" | "COMPLETED" | "REJECTED" | "FAILED";
export type WithdrawalStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface BankInfo {
  bankName: string;
  accountNo: string;
  holder: string;
}
export interface Receipt {
  fileName: string;
  signature: string;
  uploadedAt: string;
}
export interface RefundRequest {
  id: string;
  requester: "TENANT" | "SYSTEM";
  amountVnd: number;
  reason: string;
  bank: BankInfo;
  status: RefundStatus;
  requestedAt: string;
  processedAt?: string;
  note?: string;
  receipt?: Receipt;
}
export interface WithdrawalRequest {
  id: string;
  amountVnd: number;
  bank: BankInfo;
  status: WithdrawalStatus;
  requestedAt: string;
  processedAt?: string;
  note?: string;
  receipt?: Receipt;
}
export interface Deposit {
  id: string;
  code: string;
  listing: { id: string; title: string; address: string; priceVnd: number };
  owner: { name: string; email: string; phone: string };
  tenant: { name: string; email: string; phone: string };
  amountVnd: number;
  status: DepositStatus;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  payosOrderCode: number;
  payosReference?: string;
  adminConfirmedAt?: string;
  sellerAcknowledgedAt?: string;
  releasedAt?: string;
  releaseTrigger?: "TENANT" | "AUTO";
  latePayment?: boolean;
  refund?: RefundRequest;
  withdrawal?: WithdrawalRequest;
}

export const STATUS_LABEL: Record<DepositStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  REFUND_REQUESTED: "Yêu cầu hoàn",
  RELEASED: "Đã giải ngân",
  REFUNDED: "Đã hoàn tiền",
  WITHDRAWN: "Đã rút tiền",
  EXPIRED: "Hết hạn",
};
export const STATUS_PILL: Record<DepositStatus, string> = {
  PENDING_PAYMENT: "bg-[#ECEAE6] text-[#5C5A56] dark:bg-[#2A2927] dark:text-[#C9C6C0]",
  PAID: "bg-[#F0E5CE] text-[#765A22] dark:bg-[#352C1A] dark:text-[#DCC28E]",
  REFUND_REQUESTED: "bg-[#F1DDD5] text-[#86402F] dark:bg-[#38221C] dark:text-[#E3AE9F]",
  RELEASED: "bg-[#DCE6EE] text-[#2F4A60] dark:bg-[#1D2A35] dark:text-[#A9C2D6]",
  REFUNDED: "bg-[#E7E2EE] text-[#4E3F66] dark:bg-[#29233A] dark:text-[#C4B5DC]",
  WITHDRAWN: "bg-[#DFE8DA] text-[#3E5638] dark:bg-[#1F2A1C] dark:text-[#B7CCAD]",
  EXPIRED: "bg-[#ECEAE6] text-[#8A8780] dark:bg-[#2A2927] dark:text-[#8F8B84]",
};
export const STATUS_ORDER: DepositStatus[] = ["PENDING_PAYMENT", "PAID", "REFUND_REQUESTED", "RELEASED", "REFUNDED", "WITHDRAWN", "EXPIRED"];

export const HOUR = 3_600_000;
export const REFUND_WINDOW_H = 48;
export const AUTO_RELEASE_H = 72;
export const REFUND_RATE = 0.7;

// ─── Sinh dữ liệu mẫu (tin, người thuê, chủ trọ lấy theo tài khoản seed của BE) ──
const LISTINGS = [
  { id: "c0000000-0000-4000-8000-000000000001", title: "Phòng trọ gần bệnh viện Bạch Mai, có gác xép", address: "Ngõ 78 Giải Phóng, Hai Bà Trưng", priceVnd: 3_200_000, owner: 0 },
  { id: "c0000000-0000-4000-8000-000000000002", title: "Phòng khép kín gần ngã tư Vọng", address: "Phố Vọng, Hai Bà Trưng", priceVnd: 3_800_000, owner: 1 },
  { id: "c0000000-0000-4000-8000-000000000004", title: "Phòng gần ĐH Bách Khoa, cho sinh viên", address: "Tạ Quang Bửu, Hai Bà Trưng", priceVnd: 3_500_000, owner: 0 },
  { id: "c0000000-0000-4000-8000-000000000005", title: "Phòng trọ gần ĐH Kinh tế Quốc dân", address: "Trần Đại Nghĩa, Hai Bà Trưng", priceVnd: 3_000_000, owner: 1 },
  { id: "c0000000-0000-4000-8000-000000000007", title: "Căn hộ mini phố Đại La, 1 phòng ngủ", address: "Phố Đại La, Hai Bà Trưng", priceVnd: 6_500_000, owner: 0 },
  { id: "c0000000-0000-4000-8000-000000000009", title: "Căn hộ 2 phòng ngủ khu Kim Liên", address: "Khu tập thể Kim Liên, Đống Đa", priceVnd: 9_500_000, owner: 2 },
  { id: "c0000000-0000-4000-8000-000000000010", title: "Phòng trọ phố Trương Định", address: "Phố Trương Định, Hoàng Mai", priceVnd: 3_100_000, owner: 0 },
];
const OWNERS = [
  { name: "Nguyễn Văn Hùng", email: "landlord1@seed.realestate.local", phone: "0901 234 567" },
  { name: "Trần Thị Lan", email: "landlord2@seed.realestate.local", phone: "0912 345 678" },
  { name: "Lê Quang Minh", email: "landlord3@seed.realestate.local", phone: "0987 654 321" },
];
const TENANTS = [
  { name: "Bùi Thanh Mai", email: "tenant1@seed.realestate.local", phone: "0934 112 233" },
  { name: "Hoàng Gia Bảo", email: "tenant2@seed.realestate.local", phone: "0968 445 566" },
  { name: "Vũ Ngọc Anh", email: "tenant3@seed.realestate.local", phone: "0977 889 900" },
  { name: "Đỗ Minh Tuấn", email: "tenant4@seed.realestate.local", phone: "0903 556 677" },
  { name: "Phạm Thu Hà", email: "tenant5@seed.realestate.local", phone: "0945 221 100" },
  { name: "Nguyễn Văn An", email: "user@smartestate.vn", phone: "0911 000 222" },
];
const BANKS = ["Vietcombank", "Techcombank", "MB Bank", "VietinBank", "BIDV", "ACB"];

const bankOf = (name: string, seed: number): BankInfo => ({
  bankName: BANKS[seed % BANKS.length],
  accountNo: String(1_000_000_000 + ((seed * 7_919_311) % 8_999_999_999)),
  holder: name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toUpperCase(),
});

/** Kịch bản cho từng đơn: [ngày trước hôm nay, trạng thái, phụ] */
type Scenario = [number, DepositStatus, ("confirmed" | "acked" | "refundPending" | "refundFailed" | "withdrawPending" | "late" | "auto")[]];
const SCENARIOS: Scenario[] = [
  [168, "WITHDRAWN", ["confirmed", "acked"]],
  [160, "WITHDRAWN", ["confirmed", "acked", "auto"]],
  [150, "REFUNDED", []],
  [135, "WITHDRAWN", ["confirmed", "acked"]],
  [128, "EXPIRED", []],
  [118, "WITHDRAWN", ["confirmed", "acked", "auto"]],
  [104, "WITHDRAWN", ["confirmed", "acked"]],
  [96, "REFUNDED", []],
  [84, "WITHDRAWN", ["confirmed", "acked"]],
  [72, "WITHDRAWN", ["confirmed", "acked", "auto"]],
  [61, "EXPIRED", ["late"]],
  [55, "WITHDRAWN", ["confirmed", "acked"]],
  [44, "WITHDRAWN", ["confirmed", "acked"]],
  [36, "REFUNDED", []],
  [27, "WITHDRAWN", ["confirmed", "acked", "auto"]],
  [19, "RELEASED", ["confirmed", "acked", "withdrawPending"]],
  [12, "RELEASED", ["confirmed", "acked", "withdrawPending"]],
  [8, "RELEASED", ["confirmed", "acked"]],
  [4.2, "RELEASED", ["confirmed", "acked", "withdrawPending"]],
  [2.4, "PAID", ["confirmed", "acked"]],
  [1.6, "PAID", ["confirmed"]],
  [1.1, "REFUND_REQUESTED", ["refundPending"]],
  [0.8, "REFUND_REQUESTED", ["refundFailed"]],
  [0.5, "PAID", []],
  [0.2, "PAID", []],
  [0.004, "PENDING_PAYMENT", []],
];

const iso = (t: number) => new Date(t).toISOString();

const generate = (): Deposit[] => {
  const now = Date.now();
  return SCENARIOS.map(([daysAgo, status, flags], i) => {
    const listing = LISTINGS[(i * 3) % LISTINGS.length];
    const owner = OWNERS[listing.owner];
    const tenant = TENANTS[(i * 5 + 1) % TENANTS.length];
    const amountVnd = listing.priceVnd * (i % 3 === 0 ? 1 : 2);
    const created = now - daysAgo * 24 * HOUR;
    const paid = created + (3 + (i % 6)) * 60_000;
    const has = (f: Scenario[2][number]) => flags.includes(f);
    const isPaid = status !== "PENDING_PAYMENT" && status !== "EXPIRED";
    const d: Deposit = {
      id: `dep-${String(i + 1).padStart(3, "0")}`,
      code: `DC-${new Date(created).toISOString().slice(2, 10).replace(/-/g, "")}-${String(101 + i)}`,
      listing: { id: listing.id, title: listing.title, address: listing.address, priceVnd: listing.priceVnd },
      owner,
      tenant,
      amountVnd,
      status,
      createdAt: iso(created),
      expiresAt: iso(created + 10 * 60_000),
      payosOrderCode: 260_000 + i * 37,
    };
    if (isPaid) {
      d.paidAt = iso(paid);
      d.payosReference = `FT${26_300 + i}${String(4_812_000 + i * 913).slice(0, 7)}`;
    }
    if (has("confirmed")) d.adminConfirmedAt = iso(paid + 2 * HOUR);
    if (has("acked")) d.sellerAcknowledgedAt = iso(paid + 5 * HOUR);
    if (status === "RELEASED" || status === "WITHDRAWN") {
      const auto = has("auto");
      d.releasedAt = iso(auto ? paid + AUTO_RELEASE_H * HOUR : paid + (20 + i) * HOUR);
      d.releaseTrigger = auto ? "AUTO" : "TENANT";
    }
    if (status === "WITHDRAWN" || has("withdrawPending")) {
      const requested = Date.parse(d.releasedAt!) + 6 * HOUR;
      d.withdrawal = {
        id: `wd-${i + 1}`,
        amountVnd,
        bank: bankOf(owner.name, i + 3),
        status: status === "WITHDRAWN" ? "COMPLETED" : "PENDING",
        requestedAt: iso(requested),
        ...(status === "WITHDRAWN"
          ? { processedAt: iso(requested + 20 * HOUR), receipt: { fileName: `bill-rut-${i + 1}.jpg`, signature: `seed-wd-${i}`, uploadedAt: iso(requested + 20 * HOUR) } }
          : {}),
      };
    }
    if (status === "REFUNDED" || status === "REFUND_REQUESTED") {
      const requested = paid + (6 + i) * HOUR;
      d.refund = {
        id: `rf-${i + 1}`,
        requester: "TENANT",
        amountVnd: Math.round(amountVnd * REFUND_RATE),
        reason: ["Tìm được phòng gần chỗ làm hơn", "Gia đình thay đổi kế hoạch", "Phòng không đúng như mô tả khi đến xem"][i % 3],
        bank: bankOf(tenant.name, i),
        status: status === "REFUNDED" ? "COMPLETED" : has("refundFailed") ? "FAILED" : "PENDING_ADMIN",
        requestedAt: iso(requested),
        ...(status === "REFUNDED"
          ? { processedAt: iso(requested + 10 * HOUR), receipt: { fileName: `bill-hoan-${i + 1}.jpg`, signature: `seed-rf-${i}`, uploadedAt: iso(requested + 10 * HOUR) } }
          : has("refundFailed")
            ? { processedAt: iso(requested + 3 * HOUR), note: "Sai số tài khoản người nhận" }
            : {}),
      };
    }
    if (has("late")) {
      d.latePayment = true;
      d.paidAt = iso(created + 11 * 60_000);
      d.payosReference = `FT${26_300 + i}LATE`;
      d.refund = {
        id: `rf-late-${i + 1}`,
        requester: "SYSTEM",
        amountVnd,
        reason: "Tiền đến sau khi đơn hết hạn giữ chỗ — hoàn 100%",
        bank: bankOf(tenant.name, i),
        status: "COMPLETED",
        requestedAt: iso(created + 11 * 60_000),
        processedAt: iso(created + 30 * HOUR),
        receipt: { fileName: `bill-hoan-tre-${i + 1}.jpg`, signature: `seed-late-${i}`, uploadedAt: iso(created + 30 * HOUR) },
      };
    }
    return d;
  });
};

export const depositsStore = createLocalStore<Deposit[]>("smart_estate_admin_deposits_v1", generate);
export const useDeposits = depositsStore.useStore;

// ─── Hành động của admin (đều kiểm tra trạng thái trước khi chuyển, như UPDATE có điều kiện) ──
export class ActionError extends Error {}

const update = (id: string, expect: (d: Deposit) => boolean, change: (d: Deposit) => Deposit, msg: string) => {
  let ok = false;
  depositsStore.set((list) =>
    list.map((d) => {
      if (d.id !== id || !expect(d)) return d;
      ok = true;
      return change(d);
    }),
  );
  if (!ok) throw new ActionError(msg);
};

/** Chứng từ đã dùng cho lệnh khác thì từ chối (BR-17) */
const usedSignatures = () =>
  new Set(depositsStore.get().flatMap((d) => [d.refund?.receipt?.signature, d.withdrawal?.receipt?.signature]).filter(Boolean));

export const makeReceipt = async (file: File): Promise<Receipt> => {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  const signature = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  if (usedSignatures().has(signature)) throw new ActionError("Chứng từ này đã được dùng cho một lệnh khác.");
  return { fileName: file.name, signature, uploadedAt: new Date().toISOString() };
};

const now = () => new Date().toISOString();

/** Admin xác nhận đã nhận cọc và bàn giao đơn cho chủ trọ (Hình 3.3) */
export const confirmToOwner = (id: string) =>
  update(
    id,
    (d) => d.status === "PAID" && !d.adminConfirmedAt,
    (d) => ({ ...d, adminConfirmedAt: now() }),
    "Đơn không còn ở trạng thái chờ bàn giao.",
  );

export const completeRefund = (id: string, receipt: Receipt) =>
  update(
    id,
    (d) => !!d.refund && (d.refund.status === "PENDING_ADMIN" || d.refund.status === "FAILED"),
    (d) => ({
      ...d,
      status: d.latePayment ? d.status : "REFUNDED",
      refund: { ...d.refund!, status: "COMPLETED", processedAt: now(), receipt, note: undefined },
    }),
    "Yêu cầu hoàn đã được xử lý.",
  );

export const rejectRefund = (id: string, note: string) =>
  update(
    id,
    (d) => d.status === "REFUND_REQUESTED" && d.refund?.requester === "TENANT",
    (d) => ({ ...d, status: "PAID", refund: { ...d.refund!, status: "REJECTED", processedAt: now(), note } }),
    "Chỉ từ chối được yêu cầu hoàn của người thuê đang chờ xử lý.",
  );

export const failRefund = (id: string, note: string) =>
  update(
    id,
    (d) => d.refund?.status === "PENDING_ADMIN",
    (d) => ({ ...d, refund: { ...d.refund!, status: "FAILED", processedAt: now(), note } }),
    "Yêu cầu hoàn không ở trạng thái chờ xử lý.",
  );

export const completeWithdrawal = (id: string, receipt: Receipt) =>
  update(
    id,
    (d) => d.status === "RELEASED" && d.withdrawal?.status === "PENDING",
    (d) => ({ ...d, status: "WITHDRAWN", withdrawal: { ...d.withdrawal!, status: "COMPLETED", processedAt: now(), receipt, note: undefined } }),
    "Lệnh rút không còn ở trạng thái chờ chuyển.",
  );

export const failWithdrawal = (id: string, note: string) =>
  update(
    id,
    (d) => d.withdrawal?.status === "PENDING",
    (d) => ({ ...d, withdrawal: { ...d.withdrawal!, status: "FAILED", processedAt: now(), note } }),
    "Lệnh rút không ở trạng thái chờ chuyển.",
  );

// ─── Số liệu tổng hợp ───────────────────────────────────────────────────────
export const needsHandover = (d: Deposit) => d.status === "PAID" && !d.adminConfirmedAt;
export const openRefund = (d: Deposit) => !!d.refund && (d.refund.status === "PENDING_ADMIN" || d.refund.status === "FAILED");
export const openWithdrawal = (d: Deposit) => d.withdrawal?.status === "PENDING";

export const walletSummary = (list: Deposit[]) => {
  let totalIn = 0;
  let refundOut = 0;
  let withdrawOut = 0;
  let pendingOut = 0;
  for (const d of list) {
    if (d.paidAt) totalIn += d.amountVnd;
    if (d.refund?.status === "COMPLETED") refundOut += d.refund.amountVnd;
    if (d.withdrawal?.status === "COMPLETED") withdrawOut += d.withdrawal.amountVnd;
    if (openRefund(d)) pendingOut += d.refund!.amountVnd;
    if (openWithdrawal(d)) pendingOut += d.withdrawal!.amountVnd;
  }
  /** Tiền cọc thật sự (không tính tiền đến muộn phải hoàn 100%) */
  const depositsReceived = list.filter((d) => d.paidAt && !d.latePayment).reduce((s, d) => s + d.amountVnd, 0);
  return { totalIn, refundOut, withdrawOut, balance: totalIn - refundOut - withdrawOut, pendingOut, depositsReceived };
};
