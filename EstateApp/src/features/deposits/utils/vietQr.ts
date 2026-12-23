// Đọc thông tin chuyển khoản từ chuỗi VietQR (chuẩn EMVCo) mà payOS trả về trong deposit.qrCode.
// BE không gửi riêng ngân hàng / số tài khoản / nội dung CK, nhưng các thông tin này đều nằm trong chuỗi QR.
// Chuỗi QR của payOS KHÔNG có tên chủ tài khoản.

// Chuỗi EMV là các khối nối tiếp: [mã 2 ký tự][độ dài 2 chữ số][giá trị]
const parseTlv = (text: string) => {
  const fields: Record<string, string> = {};
  let i = 0;
  while (i + 4 <= text.length) {
    const id = text.slice(i, i + 2);
    const len = Number(text.slice(i + 2, i + 4));
    if (Number.isNaN(len)) break;
    fields[id] = text.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return fields;
};

// Mã BIN (NAPAS) → tên ngân hàng. Không có trong danh sách thì hiện mã BIN
const BANK_NAMES: Record<string, string> = {
  '970422': 'MB Bank',
  '970436': 'Vietcombank',
  '970415': 'VietinBank',
  '970418': 'BIDV',
  '970405': 'Agribank',
  '970407': 'Techcombank',
  '970416': 'ACB',
  '970432': 'VPBank',
  '970423': 'TPBank',
  '970403': 'Sacombank',
  '970437': 'HDBank',
  '970441': 'VIB',
  '970443': 'SHB',
  '970448': 'OCB',
  '970426': 'MSB',
};

export type VietQrInfo = {
  bankName: string;
  accountNumber: string;
  transferNote: string; // nội dung chuyển khoản, vd "DC12345678"
};

export const parseVietQr = (qr?: string | null): VietQrInfo | null => {
  if (!qr) return null;
  const root = parseTlv(qr);
  // Trường 38: thông tin tài khoản nhận → 01: { 00: mã BIN, 01: số tài khoản }
  const beneficiary = parseTlv(parseTlv(root['38'] ?? '')['01'] ?? '');
  // Trường 62: thông tin thêm → 08: nội dung chuyển khoản
  const transferNote = parseTlv(root['62'] ?? '')['08'] ?? '';
  const bin = beneficiary['00'] ?? '';
  const accountNumber = beneficiary['01'] ?? '';
  if (!bin || !accountNumber) return null;
  return { bankName: BANK_NAMES[bin] ?? `Ngân hàng (BIN ${bin})`, accountNumber, transferNote };
};

// "012345678901" → "0123 4567 8901" cho dễ đọc
export const groupDigits = (s: string) => s.replace(/(.{4})(?=.)/g, '$1 ');
