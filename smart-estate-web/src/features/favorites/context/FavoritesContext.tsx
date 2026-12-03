"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useRequireAuth } from "@/features/auth/context/AuthPromptContext";
import { isListingId } from "@/features/listings/api/listings.api";
import type { Property } from "@/features/properties/model";
import {
  useAddFavorite,
  useClearFavorites,
  useFavoritesQuery,
  useRemoveFavorite,
} from "@/features/favorites/api/favorites.api";
import { toastError } from "@/lib/toast";

// ─── Favorites (BĐS yêu thích — API thật: /api/v1/favorites) ──────────────────

interface FavoritesContextValue {
  favorites: Property[];
  favoriteIds: string[];
  isLoading: boolean;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  removeFavorite: (id: string) => void;
  clearFavorites: () => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export const FavoritesProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const { requireAuth } = useRequireAuth();

  const query = useFavoritesQuery(isAuthenticated);
  const addFav = useAddFavorite();
  const removeFav = useRemoveFavorite();
  const clearFav = useClearFavorites();

  // Trạng thái lạc quan cục bộ để nút tim đổi màu ngay khi vừa bấm (trước khi GET /favorites về)
  const [optimisticAdded, setOptimisticAdded] = useState<string[]>([]);

  const favorites = useMemo(() => (isAuthenticated ? (query.data ?? []) : []), [isAuthenticated, query.data]);
  const favoriteIds = useMemo(() => {
    if (!isAuthenticated) return [];
    const base = favorites.map((p) => p.id);
    const extra = optimisticAdded.filter((id) => !base.includes(id));
    return [...extra, ...base];
  }, [isAuthenticated, favorites, optimisticAdded]);

  const isFavorite = useCallback(
    (id: string) => isAuthenticated && favoriteIds.includes(id),
    [isAuthenticated, favoriteIds],
  );

  const removeFavorite = useCallback(
    (id: string) => {
      setOptimisticAdded((prev) => prev.filter((x) => x !== id));
      if (!isListingId(id)) return;
      removeFav.mutate(id, {
        onError: (err) => toastError(err, "Không bỏ lưu được bất động sản"),
      });
    },
    [removeFav],
  );

  const toggleFavorite = useCallback(
    (id: string) =>
      requireAuth(
        () => {
          if (!isListingId(id)) return;
          if (favoriteIds.includes(id)) {
            removeFavorite(id);
          } else {
            setOptimisticAdded((prev) => (prev.includes(id) ? prev : [id, ...prev]));
            addFav.mutate(id, {
              onSettled: () => setOptimisticAdded((prev) => prev.filter((x) => x !== id)),
              onError: (err) => toastError(err, "Không lưu được vào yêu thích"),
            });
          }
        },
        { reason: "favorite" },
      ),
    [requireAuth, favoriteIds, removeFavorite, addFav],
  );

  const clearFavorites = useCallback(() => {
    setOptimisticAdded([]);
    clearFav.mutate(undefined, {
      onError: (err) => toastError(err, "Không xóa được danh sách yêu thích"),
    });
  }, [clearFav]);

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        favoriteIds,
        isLoading: isAuthenticated && query.isLoading,
        isFavorite,
        toggleFavorite,
        removeFavorite,
        clearFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = (): FavoritesContextValue => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within <FavoritesProvider>");
  return ctx;
};
