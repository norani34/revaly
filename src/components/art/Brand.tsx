/**
 * ReValy brand.
 * Mark: an "R" whose bowl is a return arrow — study gear comes back around and keeps its value ("Re" + "Value").
 * Tile/stroke colours come from CSS variables so the mark flips automatically in dark mode
 * (forest tile + chartreuse R in light, chartreuse tile + forest R in dark).
 */
export function RevalyMark({ size = 40, tone = 'auto', className = '' }: { size?: number; tone?: 'auto' | 'forest' | 'accent'; className?: string }) {
  const tile = tone === 'forest' ? '#1E261C' : tone === 'accent' ? '#D7F25C' : 'var(--logo-tile)';
  const ink = tone === 'forest' ? '#D7F25C' : tone === 'accent' ? '#1E261C' : 'var(--logo-ink)';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="18" fill={tile} />
      <g fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 50V14h16a9 9 0 0 1 0 18h-6" />
        <path d="M31.5 27.5 27 32l4.5 4.5" />
        <path d="M39.5 38 46.5 50" />
      </g>
    </svg>
  );
}

/** Wordmark: "Re" in sage + "Valy" in ink. Always Latin, always LTR — also inside the Arabic UI. */
export function RevalyWordmark({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={`font-display font-extrabold tracking-[-0.035em] ${className}`} dir="ltr" lang="en" style={{ fontFamily: '"Bricolage Grotesque Variable", system-ui, sans-serif' }}>
      <span className={dark ? 'text-[#9DB06C]' : 'text-sage'}>Re</span>
      <span className={dark ? 'text-night-ink' : 'text-ink'}>Valy</span>
    </span>
  );
}
