import { create } from 'zustand';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { myListingsApi } from '../api/myListings.api';
import { MyListing } from '../types/landlord.types';

interface MyListingState {
  listings: MyListing[];
  loaded: boolean;
  loading: boolean;
  error: string | null;

  load: () => Promise<void>;
  upsert: (l: MyListing) => void;
  reset: () => void;
}

const initial = {
  listings: [] as MyListing[],
  loaded: false,
  loading: false,
  error: null as string | null,
};

export const useMyListingStore = create<MyListingState>((set, get) => ({
  ...initial,

  load: async () => {
    set({ loading: true, error: null });
    try {
      set({ listings: await myListingsApi.mine(), loaded: true });
    } catch (e) {
      set({ error: getErrorMessage(e) });
    } finally {
      set({ loading: false });
    }
  },

  upsert: l => {
    const exists = get().listings.some(x => x.id === l.id);
    set({
      listings: exists
        ? get().listings.map(x => (x.id === l.id ? l : x))
        : [l, ...get().listings],
    });
  },

  reset: () => set(initial),
}));
