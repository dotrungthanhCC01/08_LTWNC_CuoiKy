"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { BeListing } from "@/features/listings/api/listings.api";
import { beToProperty } from "@/features/properties/api/properties.api";
import type { Property } from "@/features/properties/model";

export const favoriteKeys = {
  list: ["favorites", "list"] as const,
};

/** Danh sách BĐS yêu thích thật từ BE: GET /api/v1/favorites */
export const useFavoritesQuery = (enabled: boolean) =>
  useQuery({
    queryKey: favoriteKeys.list,
    queryFn: async () => {
      const res = await api.get<BeListing[]>("/favorites");
      return res.data.map(beToProperty);
    },
    enabled,
    staleTime: 30_000,
  });

export const useAddFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (listingId: string) => {
      await api.post(`/favorites/${listingId}`);
      return listingId;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: favoriteKeys.list });
    },
  });
};

export const useRemoveFavorite = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (listingId: string) => {
      await api.delete(`/favorites/${listingId}`);
      return listingId;
    },
    onMutate: async (listingId) => {
      await qc.cancelQueries({ queryKey: favoriteKeys.list });
      const prev = qc.getQueryData<Property[]>(favoriteKeys.list);
      qc.setQueryData<Property[]>(favoriteKeys.list, (old) => old?.filter((p) => p.id !== listingId) ?? []);
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(favoriteKeys.list, ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: favoriteKeys.list });
    },
  });
};

export const useClearFavorites = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.delete("/favorites");
    },
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: favoriteKeys.list });
      const prev = qc.getQueryData<Property[]>(favoriteKeys.list);
      qc.setQueryData<Property[]>(favoriteKeys.list, []);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(favoriteKeys.list, ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: favoriteKeys.list });
    },
  });
};
