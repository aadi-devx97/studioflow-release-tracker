import { AlertTriangle, X } from 'lucide-react';
import { useRef } from 'react';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface ResetDemoModalProps {
  releaseCount: number;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ResetDemoModal({
  releaseCount,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: ResetDemoModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useDialogA11y({
    isOpen: true,
    containerRef: dialogRef,
    initialFocusRef: cancelBtnRef,
    onEscape: () => {
      if (!isSubmitting) onClose();
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-demo-title"
        tabIndex={-1}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F7E3DD] text-[#A33B20] dark:bg-[#341E18] dark:text-[#F29C85]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="reset-demo-title"
                className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Restore Demo Catalog?
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                This will overwrite your current local slate.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close confirmation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Restoring demo data will replace all{' '}
            <span className="font-mono font-medium text-[var(--text-primary)]">
              {releaseCount}
            </span>{' '}
            {releaseCount === 1 ? 'release' : 'releases'} currently stored in this browser
            with the 7 default StudioFlow sample projects.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#E8C4B9] bg-[#F7E3DD] px-3 py-2 text-xs text-[#A33B20] dark:border-[#4D2D24] dark:bg-[#341E18] dark:text-[#F29C85]"
            >
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] px-5 py-3.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 rounded-lg border border-[var(--border-subtle)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={isSubmitting}
            className="h-9 rounded-lg bg-[#B03E26] px-4 text-xs font-semibold text-white hover:bg-[#96321D] disabled:opacity-60"
          >
            {isSubmitting ? 'Restoring...' : 'Confirm Reset'}
          </button>
        </div>
      </div>
    </div>
  );
}
