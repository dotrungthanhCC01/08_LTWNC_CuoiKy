/**
 * Tạo nội dung mã VietQR (chuẩn EMVCo của NAPAS) ngay trên trình duyệt — không gửi số tài khoản ra dịch vụ ngoài.
 * Mọi app ngân hàng Việt Nam quét được: điền sẵn ngân hàng, số tài khoản, số tiền và nội dung chuyển khoản.
 */

/** Mã BIN NAPAS theo tên ngân hàng (khớp `name` trong features/user/data/vietnamBanks.ts) */
const BANK_BIN: Record<string, string> = {
  vietcombank: "970436",
  techcombank: "970407",
  "mb bank": "970422",
  mbbank: "970422",
  bidv: "970418",
  vietinbank: "970415",
  acb: "970416",
  vpbank: "970432",
  tpbank: "970423",
  agribank: "970405",
  sacombank: "970403",
  hdbank: "970437",
  vib: "970441",
  shb: "970443",
  msb: "970426",
  ocb: "970448",
  seabank: "970440",
  lpbank: "970449",
  eximbank: "970431",
  "nam a bank": "970428",
  "cake by vpbank": "546034",
  timo: "963388",
};

export const bankBin = (bankName: string) => BANK_BIN[bankName.trim().toLowerCase()] ?? null;

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** CRC16-CCITT (0x1021, khởi tạo 0xFFFF) theo EMVCo */
const crc16 = (s: string) => {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
};

/** Nội dung chuyển khoản: bỏ dấu, chỉ chữ số + khoảng trắng, tối đa 50 ký tự */
export const transferNote = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);

/** null khi không biết mã ngân hàng */
export const buildVietQr = ({
  bankName,
  accountNumber,
  amountVnd,
  note,
}: {
  bankName: string;
  accountNumber: string;
  amountVnd: number;
  note: string;
}): string | null => {
  const bin = bankBin(bankName);
  if (!bin) return null;
  const merchant = tlv("00", "A000000727") + tlv("01", tlv("00", bin) + tlv("01", accountNumber.replace(/\s/g, ""))) + tlv("02", "QRIBFTTA");
  const body =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", merchant) +
    tlv("53", "704") +
    tlv("54", String(Math.round(amountVnd))) +
    tlv("58", "VN") +
    tlv("62", tlv("08", transferNote(note))) +
    "6304";
  return body + crc16(body);
};
