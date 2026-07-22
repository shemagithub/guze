import { HiOutlineX } from "react-icons/hi";
import { HiOutlineTrash, HiOutlineCheckCircle, HiOutlineExclamationTriangle } from "react-icons/hi2";

type ConfirmVariant = "danger" | "warning" | "primary";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: React.ReactNode;
  warning?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const variantStyles: Record<
  ConfirmVariant,
  { iconBg: string; iconColor: string; button: string; Icon: typeof HiOutlineTrash }
> = {
  danger: {
    iconBg: "bg-red-100 dark:bg-red-900/40",
    iconColor: "text-red-600 dark:text-red-400",
    button: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
    Icon: HiOutlineTrash,
  },
  warning: {
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
    iconColor: "text-amber-600 dark:text-amber-400",
    button: "bg-amber-500 hover:bg-amber-600 focus:ring-amber-400",
    Icon: HiOutlineExclamationTriangle,
  },
  primary: {
    iconBg: "bg-[#333B8A]/10 dark:bg-secondary/10",
    iconColor: "text-[#333B8A] dark:text-secondary",
    button: "bg-[#333B8A] hover:bg-[#2a2f73] focus:ring-[#333B8A]/40 dark:bg-secondary dark:hover:bg-secondary/90",
    Icon: HiOutlineCheckCircle,
  },
};

export default function ConfirmDialog({
  open,
  title,
  message,
  warning,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const styles = variantStyles[variant];
  const Icon = styles.Icon;

  return (
    <div
      className="fixed inset-0 z-[10060] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white dark:bg-primary-dark shadow-2xl border border-primary/10 dark:border-secondary/20 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-6 border-b border-primary/15 dark:border-secondary/15">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${styles.iconBg}`}
            >
              <Icon className={`h-6 w-6 ${styles.iconColor}`} />
            </div>
            <h3
              id="confirm-dialog-title"
              className="text-lg font-semibold text-primary dark:text-secondary leading-snug"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="shrink-0 rounded-lg p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
            aria-label="Close"
          >
            <HiOutlineX className="h-6 w-6" />
          </button>
        </div>

        <div className="px-6 py-5">
          <div className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{message}</div>
          {warning && (
            <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{warning}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-primary/15 dark:border-secondary/15 bg-gray-50/80 dark:bg-black/20">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 ${styles.button}`}
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Processing…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
