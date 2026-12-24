import type { ReactNode } from 'react';
import { sfx } from '../theme/sound';

export function Switch({ checked, onChange, label, hint, id }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; id: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="switch"
      onClick={() => {
        sfx(!checked ? 'toggleOn' : 'toggleOff');
        onChange(!checked);
      }}
      id={id}
    >
      <span>
        <span className="switch-label">{label}</span>
        {hint && <span className="switch-hint">{hint}</span>}
      </span>
      <span className="track" aria-hidden="true" />
    </button>
  );
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
  id,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  id: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label} id={id}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          aria-pressed={o.value === value}
          onClick={() => {
            if (o.value !== value) sfx('tap');
            onChange(o.value);
          }}
          id={`${id}-${o.value}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
