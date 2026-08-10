import { useCallback, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog";

type ConfirmVariant = "danger" | "warning" | "primary";

export type ConfirmOptions = {
  title: string;
  message: React.ReactNode;
  warning?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
};

type PendingConfirm = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

/**
 * Drop-in replacement for window.confirm() with the styled ConfirmDialog card.
 *
 * Usage:
 *   const { confirm, confirmDialog } = useConfirmDialog();
 *   if (!(await confirm({ title: "Delete user", message: "..." }))) return;
 *   ...
 *   return <>{...}{confirmDialog}</>
 */
export function useConfirmDialog() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [loading, setLoading] = useState(false);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve });
    });
  }, []);

  const close = useCallback(
    (result: boolean) => {
      if (loading) return;
      pending?.resolve(result);
      setPending(null);
    },
    [loading, pending]
  );

  const confirmDialog = (
    <ConfirmDialog
      open={Boolean(pending)}
      title={pending?.title || ""}
      message={pending?.message || null}
      warning={pending?.warning}
      confirmLabel={pending?.confirmLabel || "Confirm"}
      cancelLabel={pending?.cancelLabel || "Cancel"}
      variant={pending?.variant || "danger"}
      loading={loading}
      onConfirm={() => close(true)}
      onCancel={() => close(false)}
    />
  );

  return { confirm, confirmDialog, setConfirmLoading: setLoading };
}

export default useConfirmDialog;
