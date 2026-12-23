import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { walletApi } from '../api/wallet.api';
import {
  BankAccount,
  BankAccountInput,
  WalletDeposit,
  Withdrawal,
} from '../types/wallet.types';

interface WalletState {
  deposits: WalletDeposit[];
  withdrawals: Withdrawal[];
  bank: BankAccount | null | undefined;
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  loadBank: () => Promise<void>;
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

  loadBank: async () => {
    try {
      set({ bank: await walletApi.bankAccount() });
    } catch (e) {
      set({ error: getErrorMessage(e) });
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
