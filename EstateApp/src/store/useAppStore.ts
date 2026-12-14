import { create } from 'zustand';

// Thông tin đăng nhập (user, role) nằm ở useAuthStore.
// Store này giữ dữ liệu giao diện dùng chung phía khách (Client).
interface AppState {
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  favorites: ['estate-101'],
  toggleFavorite: (id) =>
    set((state) => ({
      favorites: state.favorites.includes(id)
        ? state.favorites.filter((item) => item !== id)
        : [...state.favorites, id],
    })),
}));
