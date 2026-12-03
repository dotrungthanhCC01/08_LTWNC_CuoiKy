"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/features/rental/components/RentalUi";

export interface ConfirmOptions {
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
}

/**
 * Thay `window.confirm` (hộp thoại mặc định của trình duyệt) bằng `ConfirmDialog` của web.
 *
 *   const [ask, confirmDialog] = useConfirmDialog();
 *   if (!(await ask({ title: "Xóa tin?", confirmLabel: "Xóa", danger: true }))) return;
 *   ...
 *   return <>{...}{confirmDialog}</>;
 */
export const useConfirmDialog = (): [(o: ConfirmOptions) => Promise<boolean>, ReactNode] => {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const ask = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false); // hỏi mới khi hộp cũ còn mở → coi hộp cũ là Hủy
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );

  const settle = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpts(null);
  };

  const dialog = (
    <ConfirmDialog
      open={!!opts}
      onOpenChange={(o) => !o && settle(false)}
      title={opts?.title ?? ""}
      description={opts?.description}
      confirmLabel={opts?.confirmLabel ?? "Đồng ý"}
      danger={opts?.danger}
      onConfirm={async () => settle(true)}
    />
  );

  return [ask, dialog];
};
