import { useEffect, useRef } from "react";

type Props = {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

// Fereastra de confirmare pentru actiuni care nu se pot desface (stergeri). Escape = anulare; focusul porneste pe "Anulează".
export default function ConfirmDialog({ title, children, confirmLabel, danger, busy, error, onConfirm, onCancel }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="pg-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="pg-dialog" role="alertdialog" aria-modal="true" aria-labelledby="pg-dialog-title">
        <h2 id="pg-dialog-title">{title}</h2>
        <div className="pg-dialog-body">{children}</div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="pg-actions">
          <button ref={cancel} className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            Anulează
          </button>
          <button className={`btn ${danger ? "pg-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy}>
            {busy ? "Se procesează..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
