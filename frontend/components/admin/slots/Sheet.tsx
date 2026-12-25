'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Panel over the page, at the bottom edge where a thumb reaches it. Open for as long as it is rendered. */
export default function Sheet({
  labelledBy, onClose, children,
}: { labelledBy: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  // A layout effect still finds the dialog on the page when it goes away, and only
  // closing it there gives the focus back to the slot that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // Esc and the back gesture close the dialog by themselves.
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      // The content covers the whole dialog, so a click on the dialog itself is one beside it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="mx-auto mt-auto max-h-dvh w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface-card text-ink-body shadow-lg backdrop:bg-brand-900/70"
    >
      <div className="px-4 pt-4.5 pb-5">{children}</div>
    </dialog>
  );
}
