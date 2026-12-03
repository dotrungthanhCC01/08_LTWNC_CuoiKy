import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/axios";
import { makeBeListing } from "@/test/factories";

// Mock tầng gọi API: test không cần BE chạy
const get = vi.fn();
vi.mock("@/lib/axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/axios")>();
  return { ...actual, api: { get: (...args: unknown[]) => get(...args) } };
});

const { useFavoritesQuery } = await import("@/features/favorites/api/favorites.api");

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe("useFavoritesQuery (bất đồng bộ, mock API)", () => {
  it("gọi GET /favorites và đổi dữ liệu BE sang kiểu Property cho giao diện", async () => {
    get.mockResolvedValue({ data: [makeBeListing({ id: "l9", title: "Studio Láng", priceVnd: 4_500_000 })], meta: {} });

    const { result } = renderHook(() => useFavoritesQuery(true), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith("/favorites");
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data?.[0]).toMatchObject({ id: "l9", title: "Studio Láng", listingType: "rent" });
  });

  it("API lỗi (401) thì trả trạng thái lỗi kèm ApiError", async () => {
    get.mockRejectedValue(new ApiError("Phiên đăng nhập hết hạn", "UNAUTHORIZED", 401));

    const { result } = renderHook(() => useFavoritesQuery(true), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(401);
  });

  it("chưa đăng nhập (enabled = false) thì không gọi API", () => {
    renderHook(() => useFavoritesQuery(false), { wrapper });
    expect(get).not.toHaveBeenCalled();
  });
});
