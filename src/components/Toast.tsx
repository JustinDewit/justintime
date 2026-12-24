import { RotateCcw, TriangleAlert, X } from 'lucide-react';
import { UNDO_MS, useStore } from '../app/store';
import { sfx } from '../theme/sound';
import { WaterBar } from './Water';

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
          <button
            className="btn sm lagoon"
            onClick={() => {
              sfx('undo');
              undo();
            }}
            id="toast-undo"
          >
            <RotateCcw size={14} /> Undo
          </button>
        ) : (
          <button className="icon-btn" onClick={dismissToast} aria-label="Dismiss">
            <X size={18} />
          </button>
        )}
        {toast.undo && <WaterBar value={1} drainMs={UNDO_MS} height={7} className="toast-water" />}
      </div>
    </div>
  );
}
