import { useEffect, useId, useRef } from 'react';

export default function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  busy = false,
  onConfirm,
  onCancel
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onNativeClose = () => {
      dialog.returnValue = '';
      if (open) onCancel?.();
    };
    dialog.addEventListener('close', onNativeClose);
    return () => dialog.removeEventListener('close', onNativeClose);
  }, [open, onCancel]);

  return (
    <dialog ref={dialogRef} className="admin-confirm-dialog" aria-labelledby={titleId}>
      <h1 id={titleId} style={{ fontSize: '1.35rem', marginBottom: '0.45rem' }}>{title}</h1>
      <p className="muted" style={{ fontSize: '0.9rem', margin: 0 }}>{description}</p>
      <div className="admin-confirm-actions">
        <button
          type="button"
          className="btn btn-outline"
          autoFocus
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          style={{ background: '#991b1b', borderColor: '#991b1b', color: '#fff' }}
          onClick={onConfirm}
        >
          {busy ? 'Processing…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
