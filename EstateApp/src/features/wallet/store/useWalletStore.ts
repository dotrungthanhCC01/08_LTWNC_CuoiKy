import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { walletApi } from '../api/wallet.api';
import {
  BankAccount,
  BankAccountInput,
  WalletDeposit,
  Withdrawal,
} from '../types/wallet.types';

// Dữ liệu chung cho Ví / Rút tiền / Lệnh rút: đơn cọc + lệnh rút + tài khoản nhận.
// Tạo lệnh rút / bấm "Đã nhận tiền" ở 1 màn thì các màn kia đúng ngay.
interface WalletState {
  deposits: WalletDeposit[];
  withdrawals: Withdrawal[];
  // undefined = chưa tải, null = chưa khai tài khoản
  bank: BankAccount | null | undefined;
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  createWithdrawal: (depositId: string) => Promise<Withdrawal>;
  confirmReceived: (id: string) => Promise<void>;
  saveBank: (input: BankAccountInput) => Promise<void>;
  reset: () => void;
}

const initial = {
  deposits: [] as WalletDeposit[],
  withdrawals: [] as Withdrawal[],
  bank: undefined as BankAccount | null | undefined,
  loaded: false,
  loading: false,
  error: null as string | null,
};

export const useWalletStore = create<WalletState>((set, get) => ({
  ...initial,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const [deposits, withdrawals, bank] = await Promise.all([
        walletApi.deposits(),
        walletApi.withdrawals(),
        walletApi.bankAccount(),
      ]);
      set({ deposits, withdrawals, bank, loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  createWithdrawal: async depositId => {
    const w = await walletApi.createWithdrawal(depositId);
    set({ withdrawals: [w, ...get().withdrawals.filter(x => x.id !== w.id)] });
    return w;
  },

  confirmReceived: async id => {
    const w = await walletApi.confirmReceived(id);
    set({ withdrawals: get().withdrawals.map(x => (x.id === w.id ? { ...x, ...w } : x)) });
  },

  saveBank: async input => {
    set({ bank: await walletApi.saveBankAccount(input) });
  },

  reset: () => set(initial),
}));
