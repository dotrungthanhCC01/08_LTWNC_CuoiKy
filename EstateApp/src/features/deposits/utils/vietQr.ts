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
  transferNote: string;
};

export const parseVietQr = (qr?: string | null): VietQrInfo | null => {
  if (!qr) return null;
  const root = parseTlv(qr);
  const beneficiary = parseTlv(parseTlv(root['38'] ?? '')['01'] ?? '');
  const transferNote = parseTlv(root['62'] ?? '')['08'] ?? '';
  const bin = beneficiary['00'] ?? '';
  const accountNumber = beneficiary['01'] ?? '';
  if (!bin || !accountNumber) return null;
  return { bankName: BANK_NAMES[bin] ?? `Ngân hàng (BIN ${bin})`, accountNumber, transferNote };
};

export const groupDigits = (s: string) => s.replace(/(.{4})(?=.)/g, '$1 ');
