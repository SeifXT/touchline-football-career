import type { KitColors } from '../engine/types';

interface KitBadgeProps {
  colors: KitColors;
  size?: number;
  label?: string;
}

export function KitBadge({ colors, size = 36, label }: KitBadgeProps) {
  const { primary, secondary, pattern } = colors;
  const clipId = `kit-clip-${primary.slice(1)}-${secondary.slice(1)}-${pattern}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-label={label ? `${label} colours` : undefined}
      aria-hidden={!label}
      role={label ? 'img' : undefined}
      style={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M5 4 H35 V21 C35 30 20 37 20 37 C20 37 5 30 5 21 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="40" height="40" fill={primary} />
        {pattern === 'stripes' && (
          <>
            <rect x="11" y="0" width="5" height="40" fill={secondary} />
            <rect x="24" y="0" width="5" height="40" fill={secondary} />
          </>
        )}
        {pattern === 'hoops' && (
          <>
            <rect x="0" y="10" width="40" height="6" fill={secondary} />
            <rect x="0" y="22" width="40" height="6" fill={secondary} />
          </>
        )}
        {pattern === 'halves' && <rect x="20" y="0" width="20" height="40" fill={secondary} />}
        {pattern === 'sash' && (
          <polygon points="0,30 30,0 38,0 8,38 0,38" fill={secondary} />
        )}
        {pattern === 'solid' && <rect x="0" y="4" width="40" height="4" fill={secondary} opacity="0.9" />}
      </g>
      <path
        d="M5 4 H35 V21 C35 30 20 37 20 37 C20 37 5 30 5 21 Z"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
