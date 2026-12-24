import { useId } from 'react';
import { OUTLINE, Svg, st, stThin, type ArtProps } from './types';

export function Pineapple(props: ArtProps) {
  const id = useId();
  return (
    <Svg {...props}>
      <defs>
        <clipPath id={`${id}-c`}>
          <ellipse cx="32" cy="40" rx="14.5" ry="17.5" />
        </clipPath>
      </defs>
      {/* Crown */}
      <path d="M32 25 C28 16 20 11 16 11 C21 15 24 20 26 26 Z" fill="#34c26f" {...st} />
      <path d="M32 25 C36 16 44 11 48 11 C43 15 40 20 38 26 Z" fill="#34c26f" {...st} />
      <path d="M32 24 C27 14 27 8 32 4 C37 8 37 14 32 24 Z" fill="#1f9a55" {...st} />
      <path d="M32 24 C23 19 18 19 14 22 C19 23 24 25 28 27 Z" fill="#52d687" {...stThin} />
      <path d="M32 24 C41 19 46 19 50 22 C45 23 40 25 36 27 Z" fill="#52d687" {...stThin} />
      {/* Body */}
      <ellipse cx="32" cy="40" rx="14.5" ry="17.5" fill="#ffcc3d" {...st} />
      <g clipPath={`url(#${id}-c)`}>
        <ellipse cx="38" cy="43" rx="14" ry="17" fill="#f5a623" opacity="0.55" />
        <g stroke="#b86c08" strokeWidth="1.7" opacity="0.7" strokeLinecap="round">
          <path d="M14 28 L50 56" />
          <path d="M14 38 L42 60" />
          <path d="M22 20 L52 44" />
          <path d="M50 28 L14 56" />
          <path d="M50 38 L22 60" />
          <path d="M42 20 L12 44" />
        </g>
        <ellipse cx="25" cy="34" rx="3.2" ry="6.5" fill="#fff5b8" opacity="0.7" transform="rotate(-12 25 34)" />
      </g>
      <ellipse cx="32" cy="40" rx="14.5" ry="17.5" {...st} />
    </Svg>
  );
}

export function Coconut(props: ArtProps) {
  return (
    <Svg {...props}>
      <circle cx="32" cy="34" r="21" fill="#8a5530" {...st} />
      <path d="M17 45 A21 21 0 0 0 51 25 A21 21 0 0 1 17 45 Z" fill="#6b3f22" opacity="0.65" />
      <ellipse cx="25" cy="24" rx="5" ry="3" fill="#b47a4c" opacity="0.55" transform="rotate(-28 25 24)" />
      {/* Three eyes */}
      <circle cx="28" cy="25" r="2.8" fill="#462511" />
      <circle cx="37" cy="24" r="2.6" fill="#462511" />
      <circle cx="33" cy="32" r="2.8" fill="#462511" />
      {/* Fibrous wisps */}
      <path d="M18 40 C22 44 25 46 27 49" stroke="#532d14" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d="M44 37 C42 42 39 46 36 49" stroke="#532d14" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d="M23 50 C28 52 34 52 38 50" stroke="#532d14" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <circle cx="32" cy="34" r="21" {...st} />
    </Svg>
  );
}

export function CoconutDrink(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Straw */}
      <path d="M35 28 L42 9 L48 11" stroke={OUTLINE} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M35 28 L42 9 L48 11" stroke="#ff7a59" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {/* Tiny umbrella */}
      <path d="M27 29 L19 14" {...stThin} />
      <path d="M9 19 C11 10 22 6 29 12 Z" fill="#ff4f8b" {...stThin} />
      <path d="M15 16 C17 11 22 9 25 11" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      {/* Coconut cup */}
      <path d="M13 30 C13 49 20 57 32 57 C44 57 51 49 51 30 Z" fill="#8a5530" {...st} />
      <path d="M15 39 C18 52 24 56 32 56 C41 56 47 50 49 38 C46 47 38 52 28 51 C21 50 17 45 15 39 Z" fill="#6b3f22" opacity="0.6" />
      {/* Zig-zag cracked rim + white flesh + coconut water */}
      <ellipse cx="32" cy="30" rx="19" ry="7.5" fill="#fffaf0" {...st} />
      <ellipse cx="32" cy="30" rx="14.5" ry="4.5" fill="#8fe3ff" stroke="#1d3a5c" strokeWidth="1.8" />
      <path d="M24 29.5 Q28 28 32 29.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      {/* Hibiscus garnish */}
      <circle cx="48" cy="31" r="4.5" fill="#ff4f8b" {...stThin} />
      <circle cx="48" cy="31" r="1.6" fill="#ffcc3d" />
    </Svg>
  );
}

export function Mango(props: ArtProps) {
  const id = useId();
  return (
    <Svg {...props}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe156" />
          <stop offset="55%" stopColor="#ffa931" />
          <stop offset="100%" stopColor="#ff5f5f" />
        </linearGradient>
      </defs>
      <path d="M35 15 C36 10 38 7 40 6" {...st} />
      <path d="M35 15 C42 9 50 10 53 14 C47 17 41 18 35 15 Z" fill="#34c26f" {...stThin} />
      <path d="M34 15 C44 15 51 24 49 36 C47 49 36 57 25 56 C15 55 11 45 16 35 C20 26 23 15 34 15 Z" fill={`url(#${id}-g)`} {...st} />
      <ellipse cx="26" cy="30" rx="3.2" ry="7" fill="#fff7c8" opacity="0.7" transform="rotate(24 26 30)" />
    </Svg>
  );
}

export function ShaveIce(props: ArtProps) {
  const id = useId();
  return (
    <Svg {...props}>
      <defs>
        <clipPath id={`${id}-ice`}>
          <circle cx="32" cy="24" r="17" />
        </clipPath>
      </defs>
      {/* Straw / spoon */}
      <path d="M39 14 L46 5" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      <path d="M39 14 L46 5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      {/* Cone cup */}
      <path d="M16 31 L48 31 L38 56 C37 58 27 58 26 56 Z" fill="#fff4dc" {...st} />
      <path d="M19 36 L45 36 L43 41 L21 41 Z" fill="#19c3d1" opacity="0.85" />
      <path d="M23 46 L41 46 L39.5 50 L24.5 50 Z" fill="#ff7a59" opacity="0.85" />
      <path d="M16 31 L48 31 L38 56 C37 58 27 58 26 56 Z" {...st} />
      {/* Rainbow dome */}
      <g clipPath={`url(#${id}-ice)`}>
        <rect x="13" y="6" width="14" height="30" fill="#ff4f8b" />
        <rect x="27" y="6" width="10" height="30" fill="#ffcc3d" />
        <rect x="37" y="6" width="14" height="30" fill="#19c3d1" />
        <path d="M16 25 C22 22 26 26 32 24 C38 22 42 26 48 24 L48 38 L16 38 Z" fill="#fffaf0" opacity="0.35" />
        <ellipse cx="24" cy="17" rx="4" ry="2.2" fill="#fff" opacity="0.7" transform="rotate(-28 24 17)" />
      </g>
      <path d="M15 31 C15 17 22 7 32 7 C42 7 49 17 49 31 Z" {...st} />
      {/* Fluffy cloud rim */}
      <path d="M15 31 C17 35 23 35 25 32 C28 36 36 36 39 32 C41 35 47 35 49 31" fill="#fffaf0" {...stThin} />
    </Svg>
  );
}

export function Palm(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Trunk */}
      <path d="M34 57 C36 45 34 32 29 22" stroke={OUTLINE} strokeWidth="9" strokeLinecap="round" />
      <path d="M34 57 C36 45 34 32 29 22" stroke="#c88d55" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M31 50 H36 M32 43 H37 M32 36 H36 M30 29 H34" stroke="#8a5530" strokeWidth="1.4" strokeLinecap="round" />
      {/* Sand mound */}
      <path d="M22 57 C27 52 41 52 46 57 Z" fill="#ffe7b3" {...stThin} />
      {/* Fronds */}
      <path d="M29 22 C19 16 10 21 7 29 C15 26 22 25 29 22 Z" fill="#34c26f" {...st} />
      <path d="M29 22 C20 12 13 9 9 11 C15 14 23 18 29 22 Z" fill="#52d687" {...st} />
      <path d="M29 22 C35 10 43 7 50 10 C42 14 35 18 29 22 Z" fill="#52d687" {...st} />
      <path d="M29 22 C41 16 51 21 56 30 C47 26 38 24 29 22 Z" fill="#34c26f" {...st} />
      <path d="M29 22 C38 26 45 31 48 39 C41 33 34 28 29 22 Z" fill="#1f9a55" {...stThin} />
      {/* Coconuts */}
      <circle cx="26" cy="25" r="3.4" fill="#8a5530" {...stThin} />
      <circle cx="32" cy="26" r="3.2" fill="#6b3f22" {...stThin} />
    </Svg>
  );
}

export function PalmPair(props: ArtProps) {
  return (
    <Svg {...props}>
      <path d="M8 55 Q32 46 56 55 Z" fill="#ffe7b3" {...stThin} />
      {/* Left palm */}
      <path d="M22 51 C20 40 18 32 19 24" stroke={OUTLINE} strokeWidth="7" strokeLinecap="round" />
      <path d="M22 51 C20 40 18 32 19 24" stroke="#c88d55" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M19 24 C10 20 5 25 5 31 C11 27 15 26 19 24 Z" fill="#34c26f" {...stThin} />
      <path d="M19 24 C14 14 9 13 7 15 C12 18 16 21 19 24 Z" fill="#52d687" {...stThin} />
      <path d="M19 24 C25 14 31 13 34 16 C28 19 23 21 19 24 Z" fill="#34c26f" {...stThin} />
      {/* Right palm */}
      <path d="M43 51 C45 41 47 34 45 26" stroke={OUTLINE} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M43 51 C45 41 47 34 45 26" stroke="#c88d55" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M45 26 C37 20 33 22 31 27 C36 26 41 26 45 26 Z" fill="#52d687" {...stThin} />
      <path d="M45 26 C46 16 51 13 55 15 C51 19 48 22 45 26 Z" fill="#34c26f" {...stThin} />
      <path d="M45 26 C53 23 59 27 60 33 C54 29 49 28 45 26 Z" fill="#1f9a55" {...stThin} />
    </Svg>
  );
}

export function Hammock(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Island */}
      <path d="M4 54 Q32 45 60 54 Z" fill="#ffe7b3" {...stThin} />
      {/* Left tree */}
      <path d="M12 52 C14 40 16 29 14 20" stroke={OUTLINE} strokeWidth="7" strokeLinecap="round" />
      <path d="M12 52 C14 40 16 29 14 20" stroke="#c88d55" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M14 20 C6 18 3 23 3 27 C7 24 11 22 14 20 Z" fill="#34c26f" {...stThin} />
      <path d="M14 20 C11 10 8 8 6 10 C10 13 13 17 14 20 Z" fill="#52d687" {...stThin} />
      <path d="M14 20 C20 11 26 11 28 14 C23 16 18 18 14 20 Z" fill="#34c26f" {...stThin} />
      {/* Right tree */}
      <path d="M52 52 C50 40 48 29 50 20" stroke={OUTLINE} strokeWidth="7" strokeLinecap="round" />
      <path d="M52 52 C50 40 48 29 50 20" stroke="#c88d55" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M50 20 C44 11 38 11 36 14 C41 16 46 18 50 20 Z" fill="#34c26f" {...stThin} />
      <path d="M50 20 C53 10 56 8 58 10 C54 13 51 17 50 20 Z" fill="#52d687" {...stThin} />
      <path d="M50 20 C58 18 61 23 61 27 C57 24 53 22 50 20 Z" fill="#34c26f" {...stThin} />
      {/* Ropes */}
      <path d="M15 34 L21 39 M49 34 L43 39" {...stThin} />
      {/* Hammock sling */}
      <path d="M20 38 C26 48 38 48 44 38 C38 40 26 40 20 38 Z" fill="#ff7a59" {...st} />
      <path d="M24 41 C29 45 35 45 40 41" stroke="#ffcc3d" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}

export function Hibiscus({ color = '#ff4f8b', ...props }: ArtProps & { color?: string }) {
  return (
    <Svg {...props}>
      {/* Leaves */}
      <path d="M15 44 C7 41 6 33 10 29 C16 32 19 37 15 44 Z" fill="#34c26f" {...stThin} />
      <path d="M49 20 C57 21 59 29 55 34 C49 31 46 25 49 20 Z" fill="#1f9a55" {...stThin} />
      {/* 5 rounded petals */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="32"
          cy="19"
          rx="10.5"
          ry="13"
          fill={color}
          transform={`rotate(${deg} 32 32)`}
          {...st}
        />
      ))}
      {/* Inner glow */}
      <circle cx="32" cy="32" r="7.5" fill="#c91f59" opacity="0.55" />
      <circle cx="32" cy="32" r="3.4" fill="#ffcc3d" {...stThin} />
      {/* Stamen */}
      <path d="M32 32 L43 18" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="43.5" cy="17.5" r="2.2" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.4" />
      <circle cx="40" cy="16.5" r="1.5" fill="#fff099" />
      <circle cx="45" cy="21" r="1.5" fill="#fff099" />
    </Svg>
  );
}

export function Plumeria(props: ArtProps) {
  return (
    <Svg {...props}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d="M32 32 C24 25 22 12 31 9 C40 9 41 21 32 32 Z"
          fill="#fffdf5"
          transform={`rotate(${deg} 32 32)`}
          {...st}
        />
      ))}
      <circle cx="32" cy="32" r="8" fill="#ffcc3d" />
      <circle cx="32" cy="32" r="4" fill="#ff9f1c" />
    </Svg>
  );
}

export function Lei(props: ArtProps) {
  const colors = ['#ff4f8b', '#ffcc3d', '#fffaf0', '#ff7a59', '#ff4f8b', '#ffcc3d', '#fffaf0', '#34c26f', '#ff4f8b', '#ffcc3d'];
  return (
    <Svg {...props}>
      <circle cx="32" cy="32" r="20" stroke={OUTLINE} strokeWidth="2.2" strokeDasharray="3 4" opacity="0.4" />
      {colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2 - Math.PI / 2;
        const x = 32 + Math.cos(a) * 19.5;
        const y = 32 + Math.sin(a) * 19.5;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="6.4" fill={c} {...stThin} />
            <circle cx={x} cy={y} r="1.9" fill={c === '#ffcc3d' ? '#ff7a59' : '#ffcc3d'} />
          </g>
        );
      })}
    </Svg>
  );
}

export function Volcano(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Sun peek */}
      <circle cx="46" cy="21" r="9.5" fill="#ffcc3d" {...st} />
      {/* Soft clouds */}
      <path d="M10 22 C10 18 14 16 17 17 C19 13 26 14 27 18 C30 18 31 22 28 24 H12 C9 24 10 22 10 22 Z" fill="#fffaf0" {...stThin} />
      {/* Haleakalā ridge */}
      <path d="M4 54 L23 23 C25 20 33 20 36 22 L60 54 Z" fill="#34c26f" {...st} />
      <path d="M31 22 L36 22 L60 54 L41 54 Z" fill="#1f9a55" opacity="0.6" />
      {/* Crater cap */}
      <path d="M23 23 L29 26 L36 22 C33 20 26 20 23 23 Z" fill="#8a5530" {...stThin} />
      {/* Ridge highlights */}
      <path d="M20 36 L27 29 M36 33 L43 44" stroke="#7fe39f" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <path d="M4 54 H60" {...st} />
    </Svg>
  );
}

export function Sun({ face = true, ...props }: ArtProps & { face?: boolean }) {
  return (
    <Svg {...props}>
      {/* Rays */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path
          key={deg}
          d="M32 7 L35.5 14 L28.5 14 Z"
          fill="#ffbe2e"
          transform={`rotate(${deg} 32 32)`}
          {...stThin}
        />
      ))}
      <circle cx="32" cy="32" r="16.5" fill="#ffd94a" {...st} />
      <path d="M23 23 A13 13 0 0 1 39 20" stroke="#fff9c4" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      {face && (
        <>
          <path d="M25.5 31 Q27.5 28 29.5 31" stroke={OUTLINE} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M34.5 31 Q36.5 28 38.5 31" stroke={OUTLINE} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="24" cy="35" r="2.2" fill="#ff7a59" opacity="0.55" />
          <circle cx="40" cy="35" r="2.2" fill="#ff7a59" opacity="0.55" />
          <path d="M27.5 36.5 Q32 41 36.5 36.5" stroke={OUTLINE} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

export function Cloud(props: ArtProps) {
  return (
    <Svg {...props}>
      <path
        d="M16 46 H49 C55 46 58 41 56 36 C54 32 49 30 45 31 C44 22 36 17 28 19 C22 20 18 25 18 31 C11 30 7 35 8 40 C9 44 12 46 16 46 Z"
        fill="#ffffff"
        {...st}
      />
      <path d="M16 42 H48" stroke="#d8f2ff" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
    </Svg>
  );
}

export function Rainbow(props: ArtProps) {
  return (
    <Svg {...props}>
      <path d="M8 46 A24 24 0 0 1 56 46" stroke={OUTLINE} strokeWidth="18" strokeLinecap="round" />
      <path d="M8 46 A24 24 0 0 1 56 46" stroke="#ff5e78" strokeWidth="13" strokeLinecap="round" />
      <path d="M12.5 46 A19.5 19.5 0 0 1 51.5 46" stroke="#ffcc3d" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M16.5 46 A15.5 15.5 0 0 1 47.5 46" stroke="#34c26f" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M20.5 46 A11.5 11.5 0 0 1 43.5 46" stroke="#19c3d1" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="11" cy="48" r="6" fill="#fff" {...stThin} />
      <circle cx="18" cy="49" r="5" fill="#fff" {...stThin} />
      <circle cx="53" cy="48" r="6" fill="#fff" {...stThin} />
      <circle cx="46" cy="49" r="5" fill="#fff" {...stThin} />
    </Svg>
  );
}
