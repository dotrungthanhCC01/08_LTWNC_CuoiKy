"use client";

import { RefreshCw } from "lucide-react";
import { useIsFetching, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

/**
 * Nút "Làm mới": tải lại các truy vấn có tiền tố khóa cho trước (mặc định: lịch xem, đặt cọc, giao dịch).
 * Icon xoay trong lúc đang tải — kể cả khi trang tự tải lại.
 */
export const RefreshButton = ({
  keys = [["rental"], ["payments"]],
  className,
  label = "Làm mới",
}: {
  keys?: QueryKey[];
  className?: string;
  label?: string;
}) => {
  const qc = useQueryClient();
  const fetching = useIsFetching({ predicate: (q) => keys.some((k) => k.every((part, i) => q.queryKey[i] === part)) }) > 0;

  return (
    <button
      type="button"
      onClick={() => keys.forEach((queryKey) => qc.invalidateQueries({ queryKey }))}
      disabled={fetching}
      title="Tải lại dữ liệu mới nhất"
      className={cn(
        "inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 text-[12.5px] font-semibold text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900 disabled:cursor-wait cursor-pointer dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-white dark:hover:text-white",
        className,
      )}
    >
      <RefreshCw className={cn("h-3.5 w-3.5", fetching && "animate-spin")} />
      {label}
    </button>
  );
};
