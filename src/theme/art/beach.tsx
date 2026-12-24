import { useId } from 'react';
import { OUTLINE, Svg, st, stThin, type ArtProps } from './types';

export function Surfboard({ color = '#ff7a59', ...props }: ArtProps & { color?: string }) {
  const id = useId();
  return (
    <Svg {...props}>
      <g transform="rotate(28 32 32)">
        <defs>
          <clipPath id={`${id}-sb`}>
            <path d="M32 6 C41 14 43 32 41 51 C39 56 36 58 32 58 C28 58 25 56 23 51 C21 32 23 14 32 6 Z" />
          </clipPath>
        </defs>
        <path d="M32 6 C41 14 43 32 41 51 C39 56 36 58 32 58 C28 58 25 56 23 51 C21 32 23 14 32 6 Z" fill="#fffaf0" {...st} />
        <g clipPath={`url(#${id}-sb)`}>
          <rect x="18" y="6" width="28" height="20" fill={color} />
          <rect x="18" y="34" width="28" height="26" fill="#19c3d1" />
          <path d="M32 6 V58" stroke="#ffcc3d" strokeWidth="3.6" />
          <rect x="18" y="25" width="28" height="9" fill="#ffe7b3" />
          <circle cx="32" cy="30" r="4.8" fill="#ff4f8b" stroke={OUTLINE} strokeWidth="1.4" />
          <circle cx="32" cy="30" r="1.6" fill="#ffcc3d" />
          <path d="M27 14 V24" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        </g>
        <path d="M32 6 C41 14 43 32 41 51 C39 56 36 58 32 58 C28 58 25 56 23 51 C21 32 23 14 32 6 Z" {...st} />
      </g>
    </Svg>
  );
}

export function Jeep(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Surfboard strapped on roof */}
      <g transform="rotate(-3 33 14)">
        <ellipse cx="33" cy="13.5" rx="19" ry="4" fill="#ff7a59" {...stThin} />
        <path d="M16 13.5 H50" stroke="#ffcc3d" strokeWidth="1.8" />
        <path d="M24 10 V17 M42 10 V17" stroke={OUTLINE} strokeWidth="1.8" />
      </g>
      {/* Roll bar & windshield */}
      <path d="M16 32 L18 18 H40 L44 32" stroke={OUTLINE} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 32 L18 18 H40 L44 32" stroke="#5d738a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29 18 V32" {...stThin} />
      {/* Windshield glass */}
      <path d="M31 20 H39 L42 30 H31 Z" fill="#bff4ff" {...stThin} />
      <path d="M34 22 L38 28" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
      {/* Main body */}
      <path d="M8 32 H54 C56 32 57 34 57 36 V44 H8 V32 Z" fill="#ffcc3d" {...st} />
      <path d="M12 37 H48" stroke="#ff7a59" strokeWidth="3.2" strokeLinecap="round" />
      {/* Spare tire on back */}
      <rect x="4" y="31" width="5" height="12" rx="2" fill="#2c3e50" {...stThin} />
      {/* Headlight & bumper */}
      <circle cx="55.5" cy="37" r="3" fill="#fff5b8" {...stThin} />
      <rect x="52" y="42" width="7" height="4" rx="2" fill="#465b70" {...stThin} />
      <rect x="6" y="42" width="8" height="4" rx="2" fill="#465b70" {...stThin} />
      {/* Fender arches */}
      <path d="M11 44 A8.5 8.5 0 0 1 28 44" fill="#d99416" {...stThin} />
      <path d="M37 44 A8.5 8.5 0 0 1 54 44" fill="#d99416" {...stThin} />
      {/* Offroad chunky wheels */}
      <circle cx="19.5" cy="46.5" r="8.2" fill="#2c3e50" {...st} />
      <circle cx="19.5" cy="46.5" r="3.6" fill="#d9e6f0" {...stThin} />
      <circle cx="45.5" cy="46.5" r="8.2" fill="#2c3e50" {...st} />
      <circle cx="45.5" cy="46.5" r="3.6" fill="#d9e6f0" {...stThin} />
    </Svg>
  );
}

export function Ukulele(props: ArtProps) {
  return (
    <Svg {...props}>
      <g transform="rotate(34 32 32)">
        {/* Neck & headstock */}
        <rect x="29" y="12" width="6" height="22" fill="#8a5530" {...stThin} />
        <rect x="27" y="5" width="10" height="8" rx="2" fill="#6b3f22" {...stThin} />
        {/* Tuning pegs */}
        <circle cx="25" cy="7.5" r="1.5" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="25" cy="11" r="1.5" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="39" cy="7.5" r="1.5" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.2" />
        <circle cx="39" cy="11" r="1.5" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.2" />
        {/* Figure-8 body */}
        <path
          d="M25 32 C19 32 18 40 22 43 C16 47 18 57 32 57 C46 57 48 47 42 43 C46 40 45 32 39 32 Z"
          fill="#d98c4a"
          {...st}
        />
        <circle cx="32" cy="41" r="4.8" fill="#462511" stroke="#ffe7b3" strokeWidth="1.6" />
        <rect x="27" y="49" width="10" height="2.8" rx="1" fill="#462511" />
        {/* Strings */}
        <path d="M30 10 V50 M31.3 10 V50 M32.7 10 V50 M34 10 V50" stroke="#fffaf0" strokeWidth="0.8" opacity="0.85" />
      </g>
    </Svg>
  );
}

export function Piano(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Koa-wood island keyboard body */}
      <rect x="7" y="15" width="50" height="36" rx="7" fill="#b56c35" {...st} />
      {/* Warm top rail highlight */}
      <rect x="10" y="18" width="44" height="8" rx="3" fill="#d98c4a" {...stThin} />
      {/* Tiny hibiscus decal */}
      <circle cx="17" cy="22" r="2.6" fill="#ff4f8b" stroke={OUTLINE} strokeWidth="1.2" />
      <circle cx="17" cy="22" r="0.9" fill="#ffcc3d" />
      {/* Sound dots / vents */}
      <circle cx="44" cy="22" r="1.2" fill="#462511" />
      <circle cx="48" cy="22" r="1.2" fill="#462511" />
      {/* 5 ivory white keys */}
      <rect x="11" y="27" width="42" height="20" rx="3" fill="#fffaf0" {...stThin} />
      <path d="M19.4 27 V47 M27.8 27 V47 M36.2 27 V47 M44.6 27 V47" stroke={OUTLINE} strokeWidth="1.6" />
      {/* 3 dark navy black keys */}
      <rect x="16.4" y="27" width="6" height="12" rx="1.6" fill={OUTLINE} />
      <rect x="24.8" y="27" width="6" height="12" rx="1.6" fill={OUTLINE} />
      <rect x="41.6" y="27" width="6" height="12" rx="1.6" fill={OUTLINE} />
      {/* Little key shine */}
      <path d="M14 42 H17 M22 42 H25 M31 42 H34 M39 42 H42 M48 42 H50" stroke="#cdeaf2" strokeWidth="1.6" strokeLinecap="round" />
    </Svg>
  );
}

export function Tiki(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Leaf crown */}
      <path d="M18 17 C16 9 22 6 26 11 Z" fill="#34c26f" {...stThin} />
      <path d="M32 16 C28 6 36 6 32 16 Z" fill="#1f9a55" {...stThin} />
      <path d="M46 17 C48 9 42 6 38 11 Z" fill="#34c26f" {...stThin} />
      <rect x="16" y="15" width="32" height="42" rx="9" fill="#9c5c30" {...st} />
      {/* Carved brow */}
      <path d="M16 25 H48" stroke="#6b3f22" strokeWidth="2.4" />
      {/* Eyes */}
      <ellipse cx="25" cy="31" rx="4.5" ry="3.2" fill="#ffcc3d" {...stThin} />
      <ellipse cx="39" cy="31" rx="4.5" ry="3.2" fill="#ffcc3d" {...stThin} />
      <circle cx="25" cy="31" r="1.4" fill={OUTLINE} />
      <circle cx="39" cy="31" r="1.4" fill={OUTLINE} />
      {/* Nose */}
      <path d="M32 28 L29 38 H35 Z" fill="#7a4524" {...stThin} />
      {/* Big cheeky grin */}
      <path d="M21 43 C25 41 39 41 43 43 C43 50 38 52 32 52 C26 52 21 50 21 43 Z" fill="#fffaf0" {...stThin} />
      <path d="M21 47 H43 M27 42 V51 M32 42 V52 M37 42 V51" stroke={OUTLINE} strokeWidth="1.4" />
      {/* Side chevrons */}
      <path d="M16 36 L20 39 L16 42 M48 36 L44 39 L48 42" stroke="#ffcc3d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Umbrella(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Pole */}
      <path d="M33 27 L27 56" stroke={OUTLINE} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M33 27 L27 56" stroke="#c88d55" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18 56 Q27 51 36 56 Z" fill="#ffe7b3" {...stThin} />
      {/* Canopy tilted */}
      <g transform="rotate(-12 32 28)">
        <path d="M8 29 C11 11 22 7 32 7 C42 7 53 11 56 29 Z" fill="#ff4f8b" {...st} />
        <path d="M20 29 C22 14 27 8 32 7 C37 8 42 14 44 29 Z" fill="#fffaf0" {...stThin} />
        <path d="M27 29 C28 16 30 9 32 7 C34 9 36 16 37 29 Z" fill="#19c3d1" {...stThin} />
        <circle cx="32" cy="6.5" r="2.6" fill="#ffcc3d" {...stThin} />
      </g>
    </Svg>
  );
}

export function Sandcastle(props: ArtProps) {
  return (
    <Svg {...props}>
      <path d="M6 54 H58" {...st} />
      {/* Side towers */}
      <rect x="10" y="29" width="12" height="25" fill="#ffd98a" {...st} />
      <rect x="42" y="29" width="12" height="25" fill="#ffd98a" {...st} />
      {/* Center keep */}
      <rect x="20" y="21" width="24" height="33" fill="#ffe7b3" {...st} />
      {/* Battlements */}
      <path d="M10 29 V24 H14 V27 H18 V24 H22 V29 M42 29 V24 H46 V27 H50 V24 H54 V29" fill="#ffd98a" {...stThin} />
      <path d="M20 21 V16 H25 V19 H29.5 V16 H34.5 V19 H39 V16 H44 V21" fill="#ffe7b3" {...stThin} />
      {/* Flag */}
      <path d="M32 16 V6" {...stThin} />
      <path d="M32 6 L43 10 L32 13 Z" fill="#ff7a59" {...stThin} />
      {/* Arch door */}
      <path d="M27 54 V43 A5 5 0 0 1 37 43 V54 Z" fill="#8a5530" {...stThin} />
      {/* Windows */}
      <rect x="14" y="34" width="4" height="6" rx="2" fill="#8a5530" />
      <rect x="46" y="34" width="4" height="6" rx="2" fill="#8a5530" />
    </Svg>
  );
}

export function Flipflops(props: ArtProps) {
  return (
    <Svg {...props}>
      <g transform="rotate(-12 22 33)">
        <rect x="13" y="13" width="18" height="40" rx="9" fill="#19c3d1" {...st} />
        <path d="M22 24 L14.5 34 M22 24 L29.5 34" stroke="#ff7a59" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="22" cy="24" r="2.2" fill="#ffcc3d" stroke={OUTLINE} strokeWidth="1.2" />
      </g>
      <g transform="rotate(14 42 33)">
        <rect x="33" y="13" width="18" height="40" rx="9" fill="#ffcc3d" {...st} />
        <path d="M42 24 L34.5 34 M42 24 L49.5 34" stroke="#ff4f8b" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="42" cy="24" r="2.2" fill="#19c3d1" stroke={OUTLINE} strokeWidth="1.2" />
      </g>
    </Svg>
  );
}

export function Sunglasses(props: ArtProps) {
  return (
    <Svg {...props}>
      <path d="M7 26 L57 26" {...st} />
      <path d="M8 26 C8 38 14 42 21 42 C28 42 30 34 30 26 Z" fill="#1d3a5c" {...st} />
      <path d="M56 26 C56 38 50 42 43 42 C36 42 34 34 34 26 Z" fill="#1d3a5c" {...st} />
      <path d="M12 29 L17 37 M38 29 L43 37" stroke="#8fe3ff" strokeWidth="2.8" strokeLinecap="round" />
      {/* Coral top frame */}
      <path d="M6 25 H58" stroke="#ff4f8b" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M6 25 H58" {...stThin} />
    </Svg>
  );
}

export function Compass(props: ArtProps) {
  return (
    <Svg {...props}>
      <circle cx="32" cy="11" r="4" fill="#ffcc3d" {...stThin} />
      <circle cx="32" cy="34" r="21" fill="#ffcc3d" {...st} />
      <circle cx="32" cy="34" r="16" fill="#fffaf0" {...stThin} />
      <path d="M32 21 L36.5 34 L32 37 L27.5 34 Z" fill="#ff7a59" {...stThin} />
      <path d="M32 47 L27.5 34 L32 31 L36.5 34 Z" fill="#19c3d1" {...stThin} />
      <circle cx="32" cy="34" r="2.8" fill={OUTLINE} />
    </Svg>
  );
}

export function Calendar(props: ArtProps) {
  return (
    <Svg {...props}>
      <rect x="11" y="15" width="42" height="40" rx="8" fill="#fffaf0" {...st} />
      <path d="M11 23 C11 18.6 14.6 15 19 15 H45 C49.4 15 53 18.6 53 23 V27 H11 Z" fill="#19c3d1" {...st} />
      <path d="M22 10 V19 M42 10 V19" stroke={OUTLINE} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="24" cy="36" r="2.8" fill="#ffcc3d" />
      <circle cx="32" cy="36" r="2.8" fill="#34c26f" />
      <circle cx="40" cy="36" r="2.8" fill="#ff7a59" />
      <circle cx="24" cy="45" r="2.8" fill="#ff4f8b" />
      <circle cx="32" cy="45" r="2.8" fill="#19c3d1" />
      <path d="M39 45 Q42 42 44 46" stroke="#34c26f" strokeWidth="2.4" strokeLinecap="round" />
    </Svg>
  );
}
