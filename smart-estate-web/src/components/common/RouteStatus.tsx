"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, RotateCw } from "lucide-react";

/** Giao diện chờ cho loading.tsx (Suspense tự động của App Router khi chuyển trang) */
export const RouteLoading = () => (
  <div role="status" aria-live="polite" className="flex min-h-[50vh] w-full items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
    <span className="sr-only">Đang tải…</span>
  </div>
);

/** Giao diện lỗi cho error.tsx (Error Boundary theo từng khu); `retry` tải lại phần trang bị lỗi */
export const RouteError = ({ error, retry, homeHref = "/" }: { error: unknown; retry: () => void; homeHref?: string }) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
        <AlertTriangle className="h-9 w-9" />
      </div>
      <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">Đã xảy ra lỗi</h1>
      <p className="max-w-md text-sm text-zinc-500">
        Trang chưa hiển thị được. Bạn thử tải lại, nếu vẫn lỗi hãy quay về trang chủ.
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <RotateCw className="h-4 w-4" />
          Thử lại
        </button>
        <Link
          href={homeHref}
          className="inline-flex items-center rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
};
