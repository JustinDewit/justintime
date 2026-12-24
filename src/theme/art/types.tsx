import type { SVGProps } from 'react';

export type ArtProps = {
  size?: number;
  className?: string;
  title?: string;
} & Omit<SVGProps<SVGSVGElement>, 'width' | 'height'>;

export const OUTLINE = '#1d3a5c';

export function Svg({ size = 64, className, title, children, ...rest }: ArtProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      {...rest}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

/** Shared stroke props for the Maui sticker aesthetic. */
export const st = {
  stroke: OUTLINE,
  strokeWidth: 2.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const stThin = {
  stroke: OUTLINE,
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};
