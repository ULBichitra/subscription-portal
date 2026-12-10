import React from 'react';

const BRAND_BLUE = '#176bba';

// The nine bars of the UnivLabs mark on its 64x64 grid: [x, y, width, height].
const BARS: ReadonlyArray<readonly [number, number, number, number]> = [
  [15, 12, 4, 12],
  [23, 12, 4, 12],
  [33, 12, 17, 4],
  [33, 20, 17, 4],
  [15, 29, 35, 4],
  [15, 38, 22, 4],
  [15, 46, 22, 4],
  [42, 38, 4, 12],
  [50, 38, 4, 12],
];

// univlabs.in draws the glyph with thinner, near-square-ended strokes than the app-icon tile.
const GLYPH_STROKE = 3.2;

/**
 * Official UnivLabs brand mark. Colours are fixed (not theme tokens) so the mark renders
 * identically everywhere, including the printable invoice and exported PDFs.
 *
 * - variant "glyph" (default): the blue line glyph as used on univlabs.in pages.
 * - variant "tile": white bars on a blue rounded square — the favicon / PWA icon artwork,
 *   also published as /univlabs-mark.svg.
 */
export const UnivLabsMark: React.FC<{ className?: string; title?: string; variant?: 'tile' | 'glyph' }> = ({
  className = 'w-8 h-8',
  title = 'UnivLabs',
  variant = 'glyph',
}) => {
  const isTile = variant === 'tile';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={isTile ? '0 0 64 64' : '14 11 41 40'}
      role="img"
      aria-label={title}
      className={`flex-shrink-0 ${className}`}
    >
      {isTile && <rect width="64" height="64" rx="13" fill={BRAND_BLUE} />}
      <g fill={isTile ? '#ffffff' : BRAND_BLUE}>
        {BARS.map(([x, y, w, h]) => {
          if (isTile) return <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={2} />;
          // Thin the bar across its short side, keeping it centred on the original stroke.
          const vertical = h > w;
          const inset = (4 - GLYPH_STROKE) / 2;
          return (
            <rect
              key={`${x}-${y}`}
              x={vertical ? x + inset : x}
              y={vertical ? y : y + inset}
              width={vertical ? GLYPH_STROKE : w}
              height={vertical ? h : GLYPH_STROKE}
              rx={0.6}
            />
          );
        })}
      </g>
    </svg>
  );
};

/** Header lockup as on univlabs.in: the line glyph followed by the bold UNIVLABS wordmark. */
export const UnivLabsBrand: React.FC<{
  className?: string;
  markClassName?: string;
  textClassName?: string;
  gapClassName?: string;
}> = ({
  className = '',
  markClassName = 'w-6 h-6',
  textClassName = 'text-[16px] tracking-[0.05em]',
  gapClassName = 'gap-3',
}) => (
  <span className={`inline-flex items-center select-none ${gapClassName} ${className}`}>
    <UnivLabsMark className={markClassName} />
    <span className={`font-bold leading-none ${textClassName}`} style={{ color: BRAND_BLUE }}>
      UNIVLABS
    </span>
  </span>
);

export default UnivLabsMark;
