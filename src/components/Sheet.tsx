import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { sfx } from '../theme/sound';

/** Bottom drawer used for workout detail, actions, completion and setup. */
export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  id,
  tall,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  children: ReactNode;
  id: string;
  tall?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const handleClose = () => {
    sfx('close');
    onClose();
  };
  useEffect(() => {
    if (!open) return;
    sfx('open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sfx('close');
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('sheet-open');
    panel.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('sheet-open');
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-root" role="presentation">
      <div className="sheet-scrim" onClick={handleClose} />
      <div
        ref={panel}
        className={`sheet${tall ? ' tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        id={id}
        tabIndex={-1}
      >
        <div className="sheet-grip" aria-hidden="true" />
        <header className="sheet-head">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2 id={`${id}-title`}>{title}</h2>
          </div>
          <button className="icon-btn" onClick={handleClose} aria-label="Close" id={`${id}-close`}>
            <X size={22} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
