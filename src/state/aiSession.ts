import type { DamageAnalysis } from '../api/types';

/**
 * Remembers REAL damage-analysis responses for this browser session so the
 * price estimate and comparison can reference them. Nothing is ever written
 * here except an actual API response.
 */
const KEY = 'ec.damageAnalyses';

function read(): Record<string, DamageAnalysis> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export const aiSession = {
  getDamage(listingId: string): DamageAnalysis | null {
    return read()[listingId] ?? null;
  },
  setDamage(listingId: string, a: DamageAnalysis) {
    const all = read();
    all[listingId] = a;
    sessionStorage.setItem(KEY, JSON.stringify(all));
  },
  /** Distinct damage types from a completed analysis, or null when none on record. */
  damageTypes(listingId: string): string[] | null {
    const a = read()[listingId];
    if (!a || a.status !== 'completed') return null;
    return [...new Set((a.detections ?? []).map((d) => d.damage_type))];
  },
};
