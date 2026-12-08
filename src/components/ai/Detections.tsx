import { motion } from 'motion/react';
import { useState } from 'react';
import type { BBox, DamageDetection } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { EASE } from '../ui/Motion';

/**
 * Converts a returned location_or_bbox into fractional box coordinates.
 * The bounding-box convention is "To Confirm" in the Detailed Design, so we accept:
 *  - [x1, y1, x2, y2]               (Ultralytics xyxy; normalised if all values ≤ 1, else pixels)
 *  - { x, y, width, height }        (top-left + size; normalised or pixels)
 *  - { x1, y1, x2, y2 }
 * A string location (e.g. "lid, top-left") is not drawn — it is listed as text.
 */
export function toBox(b: BBox | string, nw: number, nh: number): { x: number; y: number; w: number; h: number } | null {
  if (typeof b === 'string' || !nw || !nh) return null;
  let x1: number, y1: number, x2: number, y2: number;
  if (Array.isArray(b)) [x1, y1, x2, y2] = b;
  else if ('width' in b) [x1, y1, x2, y2] = [b.x, b.y, b.x + b.width, b.y + b.height];
  else [x1, y1, x2, y2] = [b.x1, b.y1, b.x2, b.y2];
  const norm = [x1, y1, x2, y2].every((v) => v >= 0 && v <= 1);
  const sx = norm ? 1 : 1 / nw;
  const sy = norm ? 1 : 1 / nh;
  const box = { x: x1 * sx, y: y1 * sy, w: (x2 - x1) * sx, h: (y2 - y1) * sy };
  if (![box.x, box.y, box.w, box.h].every(Number.isFinite) || box.w <= 0 || box.h <= 0) return null;
  return box;
}

const COLORS = ['var(--color-accent)', 'var(--color-clay)', 'var(--color-accent)', 'var(--color-sage-soft)', 'var(--color-night-muted)'];
export const colorFor = (type: string) => COLORS[[...type].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

/** Renders an image with REAL detections drawn on top (only what the API returned). */
export function DetectionImage({ src, detections, scanning }: { src: string; detections: DamageDetection[]; scanning?: boolean }) {
  const { t, num } = useI18n();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-night-line bg-night-3">
      <img
        src={src}
        alt=""
        className="block w-full"
        onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      />
      {scanning && (
        <>
          <div className="absolute inset-0 bg-night/40" />
          <div className="scanline" />
        </>
      )}
      {size &&
        detections.map((d, i) => {
          const box = toBox(d.location_or_bbox, size.w, size.h);
          if (!box) return null;
          const color = colorFor(d.damage_type);
          return (
            <motion.div
              key={i}
              className="absolute rounded-md border-[2.5px]"
              style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%`, borderColor: color }}
              initial={{ opacity: 0, scale: 1.25 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + i * 0.12, duration: 0.45, ease: EASE }}
            >
              <span
                className="absolute -top-7 left-[-2.5px] whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[0.7rem] font-bold text-ink"
                style={{ background: color }}
                dir="ltr"
              >
                {d.damage_type} · {num(Math.round(d.confidence * 1000) / 10)}%
              </span>
              <span className="sr-only">
                {t.damage.type}: {d.damage_type}, {t.damage.confidence}: {Math.round(d.confidence * 100)}%
              </span>
            </motion.div>
          );
        })}
    </div>
  );
}

export function locationText(b: BBox | string) {
  if (typeof b === 'string') return b;
  if (Array.isArray(b)) return `[${b.map((v) => Math.round(v * 100) / 100).join(', ')}]`;
  return JSON.stringify(b);
}
