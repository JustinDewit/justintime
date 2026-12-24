import { Svg, st, stThin, type ArtProps } from './types';

export function Wave(props: ArtProps) {
  return (
    <Svg {...props}>
      <path
        d="M5 48 C8 34 17 20 31 19 C43 18 47 28 41 34 C36 38 29 36 30 30 C22 33 20 44 29 48 H59 V54 H5 Z"
        fill="#19c3d1"
        {...st}
      />
      <path d="M10 49 C14 36 22 25 32 24 C36 23.5 38 26 37 28" stroke="#8fe3ff" strokeWidth="2.8" strokeLinecap="round" />
      {/* White foam curl */}
      <circle cx="33" cy="27" r="3.6" fill="#fff" {...stThin} />
      <circle cx="39" cy="22" r="3" fill="#fff" {...stThin} />
      <circle cx="27" cy="23" r="2.2" fill="#fff" />
      <path d="M46 47 C50 43 55 43 58 47" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
    </Svg>
  );
}

export function Honu(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Flippers */}
      <path d="M23 23 C14 14 9 13 11 19 C13 24 18 27 23 29 Z" fill="#52d687" {...st} />
      <path d="M41 23 C50 14 55 13 53 19 C51 24 46 27 41 29 Z" fill="#52d687" {...st} />
      <path d="M23 44 C16 48 15 54 19 54 C23 53 26 49 27 45 Z" fill="#52d687" {...st} />
      <path d="M41 44 C48 48 49 54 45 54 C41 53 38 49 37 45 Z" fill="#52d687" {...st} />
      {/* Head */}
      <ellipse cx="32" cy="14" rx="6.8" ry="8" fill="#52d687" {...st} />
      <circle cx="29.5" cy="12" r="1.4" fill="#1d3a5c" />
      <circle cx="34.5" cy="12" r="1.4" fill="#1d3a5c" />
      <path d="M29.5 16.5 Q32 18.2 34.5 16.5" stroke="#1d3a5c" strokeWidth="1.5" strokeLinecap="round" />
      {/* Shell */}
      <ellipse cx="32" cy="34" rx="14.5" ry="17" fill="#1f9a55" {...st} />
      <ellipse cx="32" cy="34" rx="10.5" ry="12.5" fill="#2fb867" stroke="#1d3a5c" strokeWidth="1.8" />
      {/* Hex pattern */}
      <path d="M26 28 L32 24 L38 28 L38 38 L32 42 L26 38 Z" fill="#52d687" stroke="#1d3a5c" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M22 33 H26 M38 33 H42 M32 21.5 V24 M32 42 V46.5" stroke="#1d3a5c" strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}

export function Whale(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Water spout */}
      <path d="M26 21 C24 14 19 10 15 11" stroke="#8fe3ff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M29 21 C31 14 36 10 40 11" stroke="#8fe3ff" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="14" cy="11" r="2.2" fill="#8fe3ff" />
      <circle cx="41" cy="11" r="2.2" fill="#8fe3ff" />
      {/* Tail fluke */}
      <path d="M47 36 C52 29 58 27 59 31 C59 34 55 37 52 38 C56 39 59 42 57 45 C54 47 49 43 46 39 Z" fill="#0a8fb0" {...st} />
      {/* Body */}
      <path d="M8 38 C8 25 22 20 35 23 C45 25 49 33 50 38 C46 46 34 50 22 49 C13 48 8 44 8 38 Z" fill="#1b7ea6" {...st} />
      {/* Cream belly */}
      <path d="M10 40 C15 47 28 49 39 44 C30 43 18 42 10 40 Z" fill="#d9f4fb" />
      {/* Eye + smile */}
      <circle cx="18" cy="34" r="1.9" fill="#1d3a5c" />
      <path d="M11 40 Q18 43 24 39" stroke="#1d3a5c" strokeWidth="1.9" strokeLinecap="round" />
      {/* Flipper */}
      <path d="M27 42 C24 48 27 53 32 51 C33 47 32 43 29 41 Z" fill="#146c92" {...stThin} />
      {/* Highlight */}
      <path d="M22 26 Q31 24 38 28" stroke="#6fe6f0" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    </Svg>
  );
}

export function Dolphin(props: ArtProps) {
  return (
    <Svg {...props}>
      <path
        d="M9 40 C12 24 27 16 41 21 C47 23 50 28 50 33 L56 35 C57 36 55 39 51 39 L47 38 C45 43 38 45 32 43 C27 41 21 44 16 49 L14 55 L11 49 L5 46 Z"
        fill="#2bb5d9"
        {...st}
      />
      {/* Dorsal fin */}
      <path d="M27 21 C25 14 29 10 33 11 C33 15 34 19 36 21" fill="#1b8fb3" {...stThin} />
      {/* Belly */}
      <path d="M18 39 C26 32 38 30 47 35 C42 42 30 42 18 39 Z" fill="#d9f6ff" />
      <circle cx="44" cy="29" r="1.6" fill="#1d3a5c" />
      <path d="M47 35 Q51 36.5 53 35.5" stroke="#1d3a5c" strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}

export function Fish({ color = '#ff7a59', ...props }: ArtProps & { color?: string }) {
  return (
    <Svg {...props}>
      <path d="M46 32 L57 22 V42 Z" fill="#ffcc3d" {...st} />
      <path d="M22 20 C27 12 37 12 40 20" fill="#ffcc3d" {...stThin} />
      <ellipse cx="29" cy="32" rx="18" ry="13" fill={color} {...st} />
      <path d="M26 20 C23 26 23 38 26 44 M34 21 C31 27 31 37 34 43" stroke="#fffaf0" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
      <circle cx="19" cy="29" r="2.2" fill="#1d3a5c" />
      <circle cx="18.3" cy="28.3" r="0.7" fill="#fff" />
      <path d="M12 35 Q16 37 19 34" stroke="#1d3a5c" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

export function Crab(props: ArtProps) {
  return (
    <Svg {...props}>
      {/* Legs */}
      <path d="M16 39 L8 42 L6 49 M17 44 L10 49 L9 54 M48 39 L56 42 L58 49 M47 44 L54 49 L55 54" {...st} />
      {/* Claws */}
      <path d="M18 32 L11 24" {...st} />
      <path d="M6 21 C5 14 12 10 17 15 L12 18 L17 21 C13 26 7 26 6 21 Z" fill="#ff5e4d" {...st} />
      <path d="M46 32 L53 24" {...st} />
      <path d="M58 21 C59 14 52 10 47 15 L52 18 L47 21 C51 26 57 26 58 21 Z" fill="#ff5e4d" {...st} />
      {/* Eye stalks */}
      <path d="M25 27 V20 M39 27 V20" {...st} />
      <circle cx="25" cy="19" r="3.4" fill="#fff" {...stThin} />
      <circle cx="39" cy="19" r="3.4" fill="#fff" {...stThin} />
      <circle cx="25" cy="19" r="1.5" fill="#1d3a5c" />
      <circle cx="39" cy="19" r="1.5" fill="#1d3a5c" />
      {/* Body */}
      <ellipse cx="32" cy="39" rx="18" ry="12.5" fill="#ff5e4d" {...st} />
      <path d="M26 42 Q32 46 38 42" stroke="#1d3a5c" strokeWidth="2.1" strokeLinecap="round" />
      <ellipse cx="24" cy="34" rx="4" ry="2" fill="#ff9e8f" opacity="0.7" />
    </Svg>
  );
}

export function Shell(props: ArtProps) {
  return (
    <Svg {...props}>
      <path d="M23 48 H41 L37 55 H27 Z" fill="#ffc9a6" {...st} />
      <path d="M10 38 C7 22 18 11 32 11 C46 11 57 22 54 38 L41 49 H23 Z" fill="#ffe0c7" {...st} />
      <path d="M32 12 V48 M23 15 L28 48 M41 15 L36 48 M15 24 L25 48 M49 24 L39 48" stroke="#e58c73" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 38 C7 22 18 11 32 11 C46 11 57 22 54 38 L41 49 H23 Z" {...st} />
    </Svg>
  );
}

export function Starfish(props: ArtProps) {
  return (
    <Svg {...props}>
      <path
        d="M32 7 C35 16 37 22 40 24 L56 26 C49 32 44 35 43 39 L49 55 C41 49 35 46 32 47 C29 46 23 49 15 55 L21 39 C20 35 15 32 8 26 L24 24 C27 22 29 16 32 7 Z"
        fill="#ff7a59"
        {...st}
      />
      <circle cx="32" cy="31" r="2.2" fill="#fff0c9" />
      <circle cx="32" cy="21" r="1.5" fill="#fff0c9" />
      <circle cx="22" cy="29" r="1.5" fill="#fff0c9" />
      <circle cx="42" cy="29" r="1.5" fill="#fff0c9" />
      <circle cx="25" cy="42" r="1.5" fill="#fff0c9" />
      <circle cx="39" cy="42" r="1.5" fill="#fff0c9" />
    </Svg>
  );
}

export function Bubbles(props: ArtProps) {
  return (
    <Svg {...props}>
      <circle cx="25" cy="37" r="15" fill="#bff4ff" fillOpacity="0.8" {...st} />
      <path d="M17 31 A9 9 0 0 1 24 25" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="20" r="9.5" fill="#8fe3ff" fillOpacity="0.8" {...st} />
      <path d="M39 17 A5.5 5.5 0 0 1 44 13.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="45" cy="45" r="6" fill="#bff4ff" fillOpacity="0.8" {...stThin} />
    </Svg>
  );
}

export function Anchor(props: ArtProps) {
  return (
    <Svg {...props}>
      <circle cx="32" cy="14" r="5.5" fill="#8fe3ff" {...st} />
      <path d="M32 19.5 V52" {...st} strokeWidth="4.2" />
      <path d="M21 26 H43" {...st} strokeWidth="4" />
      <path d="M13 38 C14 50 22 55 32 55 C42 55 50 50 51 38" stroke="#1d3a5c" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M9 40 L13 33 L18 40 Z" fill="#19c3d1" {...stThin} />
      <path d="M46 40 L51 33 L55 40 Z" fill="#19c3d1" {...stThin} />
    </Svg>
  );
}
