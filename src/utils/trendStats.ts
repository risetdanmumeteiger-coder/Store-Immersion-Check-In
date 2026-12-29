import { VisitRecord } from '../types/immersion';
import { average, round1 } from './scoring';

export interface VisitDateOption {
  dateIso: string; // YYYY-MM-DD
  dateLabel: string; // e.g., 25 Jun 2026
  visitCount: number;
  cycles: string[];
  avgScore: number | null;
}

export interface ScoreTrendPoint {
  dateIso: string;
  dateLabel: string;
  shortDate: string; // e.g., 25 Jun
  visitCount: number;
  storeNames: string[];
  cycles: string[];
  overall: number | null;
  readiness: number | null;
  cleanliness: number | null;
  display: number | null;
  service: number | null;
}

const SHORT_MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatShortDate(dateIso: string, fallback: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!m) return fallback;
  const day = parseInt(m[3], 10);
  const monthIdx = parseInt(m[2], 10) - 1;
  return `${day} ${SHORT_MONTHS_ID[monthIdx] ?? m[2]}`;
}

/**
 * Build sorted visit-date dropdown options scoped to the selected store (or all stores).
 */
export function buildVisitDateOptions(
  visits: VisitRecord[],
  storeId: string,
): VisitDateOption[] {
  const scoped = storeId ? visits.filter((v) => v.idStore === storeId) : visits;
  const grouped = new Map<string, VisitRecord[]>();

  for (const v of scoped) {
    if (!v.tanggalIso) continue;
    const list = grouped.get(v.tanggalIso) ?? [];
    list.push(v);
    grouped.set(v.tanggalIso, list);
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateIso, list]) => {
      const cycles = Array.from(new Set(list.map((v) => v.siklusKunjungan).filter(Boolean)));
      return {
        dateIso,
        dateLabel: list[0]?.tanggalDisplay || dateIso,
        visitCount: list.length,
        cycles,
        avgScore: round1(average(list.map((v) => v.overallIndex))),
      };
    });
}

/**
 * Build chronological trend points grouped by visit date (YYYY-MM-DD).
 * Preserves N/A exclusion strictly via existing average().
 */
export function buildScoreTrendSeries(visits: VisitRecord[]): ScoreTrendPoint[] {
  const grouped = new Map<string, VisitRecord[]>();

  for (const v of visits) {
    if (!v.tanggalIso) continue;
    const list = grouped.get(v.tanggalIso) ?? [];
    list.push(v);
    grouped.set(v.tanggalIso, list);
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateIso, list]) => {
      const storeNames = Array.from(new Set(list.map((v) => v.namaStoreBaku)));
      const cycles = Array.from(new Set(list.map((v) => v.siklusKunjungan).filter(Boolean)));
      const dateLabel = list[0]?.tanggalDisplay || dateIso;

      return {
        dateIso,
        dateLabel,
        shortDate: formatShortDate(dateIso, dateLabel),
        visitCount: list.length,
        storeNames,
        cycles,
        overall: round1(average(list.map((v) => v.overallIndex))),
        readiness: round1(average(list.map((v) => v.pillarScores.readiness))),
        cleanliness: round1(average(list.map((v) => v.pillarScores.cleanliness))),
        display: round1(average(list.map((v) => v.pillarScores.display))),
        service: round1(average(list.map((v) => v.pillarScores.service))),
      };
    });
}
