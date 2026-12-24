import { ART } from './index';

/** Dev/Settings gallery showing every Maui sticker illustration. */
export function ArtGallery() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(78px, 1fr))',
        gap: '10px',
      }}
    >
      {Object.entries(ART).map(([name, Comp]) => (
        <figure
          key={name}
          style={{
            margin: 0,
            padding: '10px 4px 8px',
            display: 'grid',
            justifyItems: 'center',
            gap: '4px',
            borderRadius: '14px',
            background: '#fffaf0',
            boxShadow: 'inset 0 0 0 1.5px rgba(22, 50, 79, 0.1)',
          }}
        >
          <Comp size={46} className="sticker" />
          <figcaption style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center', lineHeight: 1.15 }}>
            {name}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
