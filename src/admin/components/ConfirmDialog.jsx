import { AlertTriangle, LoaderCircle, X } from "lucide-react";

export default function ConfirmDialog({
  open,
  title = "Confirm deletion",
  message = "This action cannot be undone.",
  confirmLabel = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-line bg-paper p-6 shadow-lift sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle aria-hidden="true" className="size-5" />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close dialog"
            className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-mist hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        <h2 id="confirm-dialog-title" className="mt-4 font-display text-xl font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-full border border-line px-5 font-sub text-sm font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-5 font-sub text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
