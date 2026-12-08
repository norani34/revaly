import type { SVGProps } from 'react';

/** Hand-made decorative marks — the brand's "marker on a notebook" layer. */

type P = SVGProps<SVGSVGElement> & { fill?: string; stroke?: string };

export function Burst({ fill = 'var(--color-accent)', stroke = 'var(--color-ink)', ...p }: P) {
  const pts: string[] = [];
  const n = 14;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? 48 : 36;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`);
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" {...p}>
      <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}

export function Asterisk({ fill = 'var(--color-ink)', ...p }: P) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" {...p}>
      {[0, 45, 90, 135].map((r) => (
        <rect key={r} x="42" y="4" width="16" height="92" rx="8" fill={fill} transform={`rotate(${r} 50 50)`} />
      ))}
    </svg>
  );
}

export function Squiggle({ stroke = 'var(--color-ink)', ...p }: P) {
  return (
    <svg viewBox="0 0 200 40" fill="none" aria-hidden="true" {...p}>
      <path
        d="M4 24c14-18 26-18 38 0s26 18 38 0 26-18 38 0 26 18 38 0 22-14 38-4"
        stroke={stroke}
        strokeWidth={7}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CurvyArrow({ stroke = 'var(--color-ink)', ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" {...p}>
      <path d="M14 20c40-6 78 14 82 58" stroke={stroke} strokeWidth={6} strokeLinecap="round" />
      <path d="M78 66l18 18 14-22" stroke={stroke} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BoltMark({ fill = 'var(--color-accent)', stroke = 'var(--color-ink)', ...p }: P) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...p}>
      <path d="M36 4 12 36h14l-4 24 28-34H36z" fill={fill} stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
    </svg>
  );
}

export function Ring({ stroke = 'var(--color-ink)', ...p }: P) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" {...p}>
      <path
        d="M50 8c26 0 44 16 42 40-2 26-24 44-48 42C20 88 6 70 9 47 12 24 30 9 58 12"
        stroke={stroke}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Lab bracket corners for scan frames. */
export function ScanCorners({ color = 'var(--color-accent)', className = '' }: { color?: string; className?: string }) {
  const c = 'absolute h-7 w-7 border-[3px]';
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      <span className={`${c} start-0 top-0 border-e-0 border-b-0 rounded-ss-lg`} style={{ borderColor: color }} />
      <span className={`${c} end-0 top-0 border-s-0 border-b-0 rounded-se-lg`} style={{ borderColor: color }} />
      <span className={`${c} start-0 bottom-0 border-e-0 border-t-0 rounded-es-lg`} style={{ borderColor: color }} />
      <span className={`${c} end-0 bottom-0 border-s-0 border-t-0 rounded-ee-lg`} style={{ borderColor: color }} />
    </div>
  );
}
