import { RotateCcw, TriangleAlert, X } from 'lucide-react';
import { UNDO_MS, useStore } from '../app/store';

export function Toast() {
  const { toast, undo, dismissToast } = useStore();
  if (!toast) return null;
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      <div className="toast hud sm raised" key={toast.id}>
        <div className="toast-text">
          <span>{toast.message}</span>
          {toast.warning && (
            <span className="toast-warn">
              <TriangleAlert size={14} /> {toast.warning}
            </span>
          )}
        </div>
        {toast.undo ? (
          <button className="btn sm primary" onClick={undo} id="toast-undo">
            <RotateCcw size={14} /> Undo
          </button>
        ) : (
          <button className="icon-btn" onClick={dismissToast} aria-label="Dismiss">
            <X size={18} />
          </button>
        )}
        {toast.undo && <span className="toast-timer" style={{ animationDuration: `${UNDO_MS}ms` }} />}
      </div>
    </div>
  );
}
