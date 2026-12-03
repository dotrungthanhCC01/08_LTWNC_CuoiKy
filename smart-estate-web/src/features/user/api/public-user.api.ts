import { useQueries, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { Dto } from "@/types/api";

/** Hồ sơ công khai (GET /users/:id), sinh từ OpenAPI của identity */
export type PublicUser = Dto<"identity", "PublicUserDto">;
export type PublicUserRole = PublicUser["role"];

export const PUBLIC_USER_ROLE_LABEL: Record<PublicUserRole, string> = {
  LANDLORD: "Chủ trọ",
  TENANT: "Người thuê",
  ADMIN: "Quản trị viên",
};

export const publicUserKeys = {
  detail: (id: string) => ["public-user", id] as const,
};

export const fetchPublicUser = (id: string) =>
  api.get<PublicUser>(`/users/${id}/public`).then((r) => r.data);

export const usePublicUser = (id: string | null | undefined) =>
  useQuery({
    queryKey: publicUserKeys.detail(id ?? ""),
    queryFn: () => fetchPublicUser(id!),
    enabled: !!id,
    staleTime: 5 * 60_000,
    retry: false,
  });

export const usePublicUsers = (ids: readonly string[]) => {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  const queries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: publicUserKeys.detail(id),
      queryFn: () => fetchPublicUser(id),
      staleTime: 5 * 60_000,
      retry: false,
    })),
  });

  const byId = new Map<string, PublicUser>();
  uniqueIds.forEach((id, idx) => {
    const data = queries[idx]?.data;
    if (data) byId.set(id, data);
  });

  return {
    byId,
    isLoading: queries.some((q) => q.isLoading),
  };
};
