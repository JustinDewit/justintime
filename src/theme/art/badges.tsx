import { OUTLINE, Svg, st, stThin, type ArtProps } from './types';

export function Shaka(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Thumb (left) + pinky (right) */}
      <path d="M22 31 L11 22 C8 19 6 24 10 28 L20 38" fill="#ffcc8a" {...st} />
      <path d="M43 32 L54 21 C57 18 60 23 56 27 L44 41" fill="#ffcc8a" {...st} />
      {/* Palm */}
      <path d="M20 34 C20 26 26 24 32 24 C39 24 44 27 44 35 V44 C44 51 39 55 32 55 C24 55 20 50 20 43 Z" fill="#ffd9a0" {...st} />
      {/* Folded middle fingers */}
      <rect x="24" y="25" width="6.5" height="12" rx="3.2" fill="#ffcc8a" {...stThin} />
      <rect x="30.5" y="24" width="6.5" height="13" rx="3.2" fill="#ffcc8a" {...stThin} />
      <rect x="37" y="26" width="6" height="11" rx="3" fill="#ffcc8a" {...stThin} />
      {/* Happy sparkles */}
      <path d="M13 13 L15 17 M50 11 L48 15 M32 9 V13" stroke="#ff7a59" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}

export function Kettlebell(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Thick rope handle */}
      <path d="M21 28 C18 14 25 9 32 9 C39 9 46 14 43 28" stroke={OUTLINE} strokeWidth="9" strokeLinecap="round" />
      <path d="M21 28 C18 14 25 9 32 9 C39 9 46 14 43 28" stroke="#c88d55" strokeWidth="4.6" strokeLinecap="round" />
      {/* Coconut bell body */}
      <circle cx="32" cy="39" r="17" fill="#8a5530" {...st} />
      <path d="M18 47 A17 17 0 0 0 48 33 A17 17 0 0 1 18 47 Z" fill="#6b3f22" opacity="0.6" />
      <circle cx="28" cy="33" r="2.2" fill="#462511" />
      <circle cx="36" cy="33" r="2.2" fill="#462511" />
      <circle cx="32" cy="39" r="2.2" fill="#462511" />
      <path d="M21 53 H43" {...st} />
      <circle cx="32" cy="39" r="17" {...st} />
    </Svg>
  );
}

export function Trophy(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Handles */}
      <path d="M18 17 H11 C9 26 14 33 21 33" stroke={OUTLINE} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M18 17 H11 C9 26 14 33 21 33" stroke="#ffcc3d" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M46 17 H53 C55 26 50 33 43 33" stroke={OUTLINE} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M46 17 H53 C55 26 50 33 43 33" stroke="#ffcc3d" strokeWidth="2.4" strokeLinecap="round" />
      {/* Pedestal */}
      <rect x="28" y="39" width="8" height="9" fill="#f5a623" {...st} />
      <rect x="20" y="48" width="24" height="7" rx="3" fill="#8a5530" {...st} />
      {/* Cup */}
      <path d="M17 11 H47 V22 C47 33 40 40 32 40 C24 40 17 33 17 22 Z" fill="#ffcc3d" {...st} />
      <path d="M23 16 V26" stroke="#fff9c4" strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
      {/* Little hibiscus badge */}
      <circle cx="32" cy="24" r="5.5" fill="#ff4f8b" {...stThin} />
      <circle cx="32" cy="24" r="2" fill="#ffcc3d" />
    </Svg>
  );
}

export function Medal(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Ribbon */}
      <path d="M20 9 L30 28 H22 L12 9 Z" fill="#19c3d1" {...st} />
      <path d="M44 9 L34 28 H42 L52 9 Z" fill="#ff4f8b" {...st} />
      {/* Medallion */}
      <circle cx="32" cy="39" r="16" fill="#ffcc3d" {...st} />
      <circle cx="32" cy="39" r="11.5" fill="#f5a623" stroke={OUTLINE} strokeWidth="1.6" />
      <path
        d="M32 31 L34.4 36.2 L40 36.9 L35.9 40.7 L37 46 L32 43.3 L27 46 L28.1 40.7 L24 36.9 L29.6 36.2 Z"
        fill="#fffaf0"
        {...stThin}
      />
    </Svg>
  );
}

export function Fire(props: ArtProps) {
  return (
    <Svg {...props}>
      <path
        d="M33 7 C38 16 48 21 48 36 C48 48 40 55 32 55 C22 55 16 47 16 37 C16 28 21 22 26 17 C26 22 29 24 31 21 C34 17 34 12 33 7 Z"
        fill="#ff7a59"
        {...st}
      />
      <path
        d="M32 27 C37 32 40 36 40 42 C40 48 36 52 32 52 C27 52 24 48 24 43 C24 38 28 33 32 27 Z"
        fill="#ffcc3d"
        {...stThin}
      />
      <circle cx="32" cy="45" r="3.5" fill="#fff9c4" />
    </Svg>
  );
}

export function Footprints(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Left foot */}
      <ellipse cx="21" cy="40" rx="6.5" ry="11" fill="#19c3d1" transform="rotate(-12 21 40)" {...st} />
      <circle cx="14" cy="25" r="2.6" fill="#19c3d1" {...stThin} />
      <circle cx="19" cy="22.5" r="2.3" fill="#19c3d1" {...stThin} />
      <circle cx="24" cy="23.5" r="2" fill="#19c3d1" {...stThin} />
      {/* Right foot */}
      <ellipse cx="43" cy="30" rx="6.5" ry="11" fill="#ff7a59" transform="rotate(12 43 30)" {...st} />
      <circle cx="50" cy="15" r="2.6" fill="#ff7a59" {...stThin} />
      <circle cx="45" cy="12.5" r="2.3" fill="#ff7a59" {...stThin} />
      <circle cx="40" cy="13.5" r="2" fill="#ff7a59" {...stThin} />
    </Svg>
  );
}
