import { PillarKey, ScoreBand, VisitRecord } from '../types/immersion';
import { average, INDICATORS, PILLAR_META, round1 } from './scoring';

export interface ScaleBucket {
  score: 1 | 2 | 3 | 4 | 5;
  count: number;
  pct: number; // 0..100 of valid non-N/A responses
}

export interface IndicatorDistributionRow {
  key: string;
  label: string;
  shortLabel: string;
  pillar: PillarKey;
  pillarLabel: string;
  pillarColor: string;
  validCount: number;
  naCount: number;
  avg5: number | null;
  score100: number | null;
  topBoxPct: number; // % score 5 of validCount
  bottomTwoPct: number; // % score 1-2 of validCount
  // Flat fields for Recharts stacked bar
  s1Count: number;
  s2Count: number;
  s3Count: number;
  s4Count: number;
  s5Count: number;
  s1Pct: number;
  s2Pct: number;
  s3Pct: number;
  s4Pct: number;
  s5Pct: number;
  buckets: ScaleBucket[];
}

/**
 * Compute exact 1–5 scale distribution and N/A counts per indicator without modifying
 * any existing scoring formula. Values equal to null (empty, "-", "Tidak Terlihat / Tidak Diakses")
 * are excluded strictly from the denominator.
 */
export function computeIndicatorDistributions(visits: VisitRecord[]): IndicatorDistributionRow[] {
  return INDICATORS.map((ind) => {
    let naCount = 0;
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const validValues: number[] = [];

    for (const v of visits) {
      const val = v.scores[ind.key];
      if (val === null || val === undefined || !Number.isFinite(val)) {
        naCount++;
        continue;
      }
      validValues.push(val);
      const rounded = Math.max(1, Math.min(5, Math.round(val))) as 1 | 2 | 3 | 4 | 5;
      counts[rounded]++;
    }

    const validCount = validValues.length;
    const pct = (c: number) => (validCount > 0 ? Math.round((c / validCount) * 1000) / 10 : 0);
    const avg5 = average(validValues);

    const s1Pct = pct(counts[1]);
    const s2Pct = pct(counts[2]);
    const s3Pct = pct(counts[3]);
    const s4Pct = pct(counts[4]);
    const s5Pct = pct(counts[5]);

    return {
      key: ind.key,
      label: ind.label,
      shortLabel: ind.shortLabel,
      pillar: ind.pillar,
      pillarLabel: ind.pillarLabel,
      pillarColor: PILLAR_META[ind.pillar].color,
      validCount,
      naCount,
      avg5: round1(avg5),
      score100: avg5 !== null ? round1((avg5 / 5) * 100) : null,
      topBoxPct: validCount > 0 ? Math.round((counts[5] / validCount) * 100) : 0,
      bottomTwoPct: validCount > 0 ? Math.round(((counts[1] + counts[2]) / validCount) * 100) : 0,
      s1Count: counts[1],
      s2Count: counts[2],
      s3Count: counts[3],
      s4Count: counts[4],
      s5Count: counts[5],
      s1Pct,
      s2Pct,
      s3Pct,
      s4Pct,
      s5Pct,
      buckets: ([1, 2, 3, 4, 5] as const).map((score) => ({
        score,
        count: counts[score],
        pct: pct(counts[score]),
      })),
    };
  });
}

export interface PillarSummaryItem {
  key: PillarKey;
  label: string;
  shortLabel: string;
  color: string;
  score100: number | null;
  avg5: number | null;
  validCount: number;
  naCount: number;
  band: ScoreBand | null;
}

export function computePillarSummaries(visits: VisitRecord[]): PillarSummaryItem[] {
  const keys: PillarKey[] = ['readiness', 'cleanliness', 'display', 'service'];
  return keys.map((pk) => {
    const vals = visits.map((v) => v.pillarScores[pk]);
    const valid = vals.filter((x): x is number => x !== null && Number.isFinite(x));
    const avg100 = round1(average(valid));
    const avg5 = avg100 !== null ? round1((avg100 / 100) * 5) : null;
    const band: ScoreBand | null =
      avg100 === null ? null : avg100 >= 85 ? 'Excellent' : avg100 >= 70 ? 'Good / Stabil' : 'Priority Action';

    return {
      key: pk,
      label: PILLAR_META[pk].label,
      shortLabel: PILLAR_META[pk].shortLabel,
      color: PILLAR_META[pk].color,
      score100: avg100,
      avg5,
      validCount: valid.length,
      naCount: vals.length - valid.length,
      band,
    };
  });
}

export function computeStoreTypeGroupedData(visits: VisitRecord[]) {
  const types = Array.from(new Set(visits.map((v) => v.jenisStore))).sort((a, b) => {
    const order: Record<string, number> = { Flagship: 0, Store: 1, 'Belum Dipetakan': 2 };
    return (order[a] ?? 9) - (order[b] ?? 9);
  });

  return types.map((jenis) => {
    const list = visits.filter((v) => v.jenisStore === jenis);
    return {
      jenis,
      n: list.length,
      storeCount: new Set(list.map((v) => v.idStore)).size,
      Overall: round1(average(list.map((v) => v.overallIndex))) ?? 0,
      Readiness: round1(average(list.map((v) => v.pillarScores.readiness))) ?? 0,
      Kebersihan: round1(average(list.map((v) => v.pillarScores.cleanliness))) ?? 0,
      'Display & VM': round1(average(list.map((v) => v.pillarScores.display))) ?? 0,
      'Stok & Staf': round1(average(list.map((v) => v.pillarScores.service))) ?? 0,
    };
  });
}

/**
 * Looker-style conditional cell class for 0-100 scores (preserving existing thresholds >=85 / 70-84.9 / <70).
 */
export function getScore100CellClass(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'bg-slate-100 text-slate-400';
  if (val >= 90) return 'bg-emerald-100 text-emerald-950 font-semibold';
  if (val >= 85) return 'bg-emerald-50 text-emerald-900 font-medium';
  if (val >= 75) return 'bg-amber-50 text-amber-900';
  if (val >= 70) return 'bg-orange-50 text-orange-900';
  return 'bg-red-100 text-red-900 font-semibold';
}

/**
 * Looker-style conditional cell class for raw 1-5 indicator scores.
 */
export function getScore5CellClass(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'bg-slate-100 text-slate-400';
  if (val >= 5) return 'bg-emerald-100 text-emerald-950 font-semibold';
  if (val >= 4) return 'bg-emerald-50 text-emerald-900 font-medium';
  if (val >= 3) return 'bg-amber-50 text-amber-900';
  if (val >= 2) return 'bg-orange-100 text-orange-950 font-semibold';
  return 'bg-red-100 text-red-950 font-bold';
}

export type IndicatorSummaryMode = 'average' | 'median';

export interface VisitIndicatorSummary {
  validCount: number;
  naCount: number;
  totalCount: number;
  average5: number | null;
  average100: number | null;
  averageBand: ScoreBand | null;
  median5: number | null;
  median100: number | null;
  medianBand: ScoreBand | null;
}

function getBandFromScore100(score100: number | null): ScoreBand | null {
  if (score100 === null || !Number.isFinite(score100)) return null;
  if (score100 >= 85) return 'Excellent';
  if (score100 >= 70) return 'Good / Stabil';
  return 'Priority Action';
}

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Compute overall score across the 14 individual indicators of a single visit,
 * supporting both Average (mean) and Median modes. N/A (null) values are excluded
 * from both calculations and never converted to 0.
 */
export function computeVisitIndicatorSummary(scores: Record<string, number | null>): VisitIndicatorSummary {
  const validValues: number[] = [];
  for (const ind of INDICATORS) {
    const val = scores[ind.key];
    if (val !== null && val !== undefined && Number.isFinite(val)) {
      validValues.push(val);
    }
  }

  const totalCount = INDICATORS.length;
  const validCount = validValues.length;
  const naCount = totalCount - validCount;

  const rawAvg = average(validValues);
  const rawMedian = computeMedian(validValues);

  const average100 = rawAvg !== null ? round1((rawAvg / 5) * 100) : null;
  const median100 = rawMedian !== null ? round1((rawMedian / 5) * 100) : null;

  return {
    validCount,
    naCount,
    totalCount,
    average5: rawAvg !== null ? Math.round(rawAvg * 100) / 100 : null,
    average100,
    averageBand: getBandFromScore100(average100),
    median5: rawMedian !== null ? Math.round(rawMedian * 100) / 100 : null,
    median100,
    medianBand: getBandFromScore100(median100),
  };
}

