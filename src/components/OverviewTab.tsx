import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Minus,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  PillarKey,
  ScoreBand,
  StoreDeltaRecord,
  StoreType,
  VisitRecord,
} from '../types/immersion';
import {
  average,
  formatDelta,
  formatScore,
  PILLAR_META,
  round1,
} from '../utils/scoring';
import {
  computeIndicatorDistributions,
  computePillarSummaries,
  computeStoreTypeGroupedData,
  getScore100CellClass,
  IndicatorDistributionRow,
} from '../utils/scoringStats';
import { ScaleDistributionChart } from './ScaleDistributionChart';
import { StoreHeatmapMatrix } from './StoreHeatmapMatrix';
import { ScoreTrendChart } from './ScoreTrendChart';
import { InfoNode } from './InfoNode';

interface OverviewTabProps {
  visits: VisitRecord[];
  trendVisits: VisitRecord[];
  selectedDate: string;
  onSelectDate: (dateIso: string) => void;
  activeStoreName?: string;
  storeDeltas: StoreDeltaRecord[];
  totalCuratedPhotos: number;
  activeCities: string[];
  onToggleCity: (city: string) => void;
  activeStoreTypes: StoreType[];
  onToggleStoreType: (storeType: StoreType) => void;
  activeScoreBand: ScoreBand | '';
  onToggleScoreBand: (band: ScoreBand | '') => void;
  onSelectStore: (storeId: string, visitId?: string) => void;
  onResetFilters: () => void;
}

type CitySortKey = 'label' | 'count' | 'overall' | PillarKey;
type ContextView = 'traffic' | 'time' | 'queue';
type BarColorMode = 'band' | 'pillar';

function getThresholdColor(val: number | null): string {
  if (val === null) return '#CBD5E1';
  if (val >= 85) return '#15803D';
  if (val >= 70) return '#D97706';
  return '#B91C1C';
}

function getBandTextClass(band: ScoreBand | null): string {
  if (band === 'Excellent') return 'text-emerald-700';
  if (band === 'Good / Stabil') return 'text-amber-700';
  if (band === 'Priority Action') return 'text-red-700';
  return 'text-slate-400';
}

function getBandTopBarClass(band: ScoreBand | null): string {
  if (band === 'Excellent') return 'bg-emerald-600';
  if (band === 'Good / Stabil') return 'bg-amber-500';
  if (band === 'Priority Action') return 'bg-red-600';
  return 'bg-slate-200';
}

function getBandShortLabel(band: ScoreBand | null): string {
  if (band === 'Excellent') return 'Excellent (≥85)';
  if (band === 'Good / Stabil') return 'Stabil (70–84.9)';
  if (band === 'Priority Action') return 'Priority (<70)';
  return 'N/A';
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  visits,
  trendVisits,
  selectedDate,
  onSelectDate,
  activeStoreName,
  storeDeltas,
  totalCuratedPhotos,
  activeCities,
  onToggleCity,
  activeStoreTypes,
  onToggleStoreType,
  activeScoreBand,
  onToggleScoreBand,
  onSelectStore,
  onResetFilters,
}) => {
  const [barColorMode, setBarColorMode] = useState<BarColorMode>('band');
  const [sortKey, setSortKey] = useState<CitySortKey>('overall');
  const [sortAsc, setSortAsc] = useState(false);
  const [contextView, setContextView] = useState<ContextView>('traffic');

  const activeStoreIds = useMemo(() => new Set(visits.map((v) => v.idStore)), [visits]);
  const relevantDeltas = useMemo(
    () => storeDeltas.filter((d) => activeStoreIds.has(d.idStore)),
    [storeDeltas, activeStoreIds],
  );

  const indicatorDistributions = useMemo(
    () => computeIndicatorDistributions(visits),
    [visits],
  );

  const pillarSummaries = useMemo(
    () => computePillarSummaries(visits),
    [visits],
  );

  const storeTypeGroupedData = useMemo(
    () => computeStoreTypeGroupedData(visits),
    [visits],
  );

  const kpis = useMemo(() => {
    const overallAvg = round1(average(visits.map((v) => v.overallIndex)));
    const overallBand: ScoreBand | null =
      overallAvg === null
        ? null
        : overallAvg >= 85
          ? 'Excellent'
          : overallAvg >= 70
            ? 'Good / Stabil'
            : 'Priority Action';

    const uniqueStores = new Set(visits.map((v) => v.idStore)).size;
    const excellentCount = visits.filter((v) => v.scoreBand === 'Excellent').length;
    const stableCount = visits.filter((v) => v.scoreBand === 'Good / Stabil').length;
    const priorityCount = visits.filter((v) => v.scoreBand === 'Priority Action').length;

    const priorityActionStores = new Set(
      visits
        .filter((v) => (v.overallIndex !== null && v.overallIndex < 70) || v.hasLowIndicator)
        .map((v) => v.idStore),
    ).size;

    const belowTargetStores = new Set(
      visits
        .filter((v) => v.overallIndex !== null && v.overallIndex < 70)
        .map((v) => v.idStore),
    ).size;

    const avgDelta = round1(average(relevantDeltas.map((d) => d.deltaTotal)));
    const improvedStores = relevantDeltas.filter((d) => d.classification === 'Membaik').length;
    const stableDeltaStores = relevantDeltas.filter((d) => d.classification === 'Stabil').length;
    const declinedStores = relevantDeltas.filter((d) => d.classification === 'Menurun').length;

    const sortedIndicators = [...indicatorDistributions].sort(
      (a, b) => (a.score100 ?? 999) - (b.score100 ?? 999),
    );
    const weakest = sortedIndicators[0] ?? null;

    const avgPhotoCompleteness = round1(average(visits.map((v) => v.kelengkapanFotoPct)));
    const totalPhotosInView = visits.reduce((sum, v) => sum + v.photos.length, 0);

    return {
      overallAvg,
      overallBand,
      uniqueStores,
      excellentCount,
      stableCount,
      priorityCount,
      priorityActionStores,
      belowTargetStores,
      avgDelta,
      improvedStores,
      stableDeltaStores,
      declinedStores,
      sortedIndicators,
      weakest,
      avgPhotoCompleteness,
      totalPhotosInView,
    };
  }, [visits, relevantDeltas, indicatorDistributions]);

  const cityRows = useMemo(() => {
    const groups = new Map<string, VisitRecord[]>();
    for (const v of visits) {
      const list = groups.get(v.kotaBaku) ?? [];
      list.push(v);
      groups.set(v.kotaBaku, list);
    }

    const rows = Array.from(groups.entries()).map(([label, list]) => ({
      label,
      count: list.length,
      storeCount: new Set(list.map((v) => v.idStore)).size,
      overall: round1(average(list.map((v) => v.overallIndex))),
      readiness: round1(average(list.map((v) => v.pillarScores.readiness))),
      cleanliness: round1(average(list.map((v) => v.pillarScores.cleanliness))),
      display: round1(average(list.map((v) => v.pillarScores.display))),
      service: round1(average(list.map((v) => v.pillarScores.service))),
    }));

    rows.sort((a, b) => {
      if (sortKey === 'label') {
        return sortAsc ? a.label.localeCompare(b.label, 'id') : b.label.localeCompare(a.label, 'id');
      }
      const av = a[sortKey] ?? -1;
      const bv = b[sortKey] ?? -1;
      return sortAsc ? av - bv : bv - av;
    });
    return rows;
  }, [visits, sortKey, sortAsc]);

  const trafficChartData = useMemo(() => {
    const order = ['Sepi', 'Normal', 'Ramai'];
    return order.map((level) => {
      const list = visits.filter((v) => v.trafficLevel === level);
      return {
        name: `${level} (n=${list.length})`,
        Overall: round1(average(list.map((v) => v.overallIndex))) ?? 0,
        Kebersihan: round1(average(list.map((v) => v.pillarScores.cleanliness))) ?? 0,
        'Staf Proaktif': round1(
          average(
            list.map((v) =>
              v.scores.stafProaktif !== null ? (v.scores.stafProaktif / 5) * 100 : null,
            ),
          ),
        ) ?? 0,
      };
    });
  }, [visits]);

  const timeChartData = useMemo(() => {
    const order = ['Pagi', 'Siang', 'Sore', 'Malam'];
    return order.map((slot) => {
      const list = visits.filter((v) => v.jamKunjungan === slot);
      return {
        name: `${slot} (n=${list.length})`,
        Overall: round1(average(list.map((v) => v.overallIndex))) ?? 0,
        Kebersihan: round1(average(list.map((v) => v.pillarScores.cleanliness))) ?? 0,
        'Staf Proaktif': round1(
          average(
            list.map((v) =>
              v.scores.stafProaktif !== null ? (v.scores.stafProaktif / 5) * 100 : null,
            ),
          ),
        ) ?? 0,
      };
    });
  }, [visits]);

  const queueChartData = useMemo(() => {
    const buckets = ['< 1 menit', '1–2 menit', '3–5 menit', '> 5 menit'];
    return buckets.map((b) => {
      const list = visits.filter((v) => v.queueBucket === b);
      const pct = visits.length > 0 ? Math.round((list.length / visits.length) * 100) : 0;
      return {
        name: b,
        Jumlah: list.length,
        Persen: pct,
      };
    });
  }, [visits]);

  const watchlist = useMemo(() => {
    const deltaByStore = new Map(storeDeltas.map((d) => [d.idStore, d.deltaTotal]));
    return [...visits]
      .sort((a, b) => {
        const aScore = a.overallIndex ?? 999;
        const bScore = b.overallIndex ?? 999;
        if (aScore !== bScore) return aScore - bScore;
        const aDelta = deltaByStore.get(a.idStore) ?? 0;
        const bDelta = deltaByStore.get(b.idStore) ?? 0;
        return aDelta - bDelta;
      })
      .slice(0, 10)
      .map((v) => ({
        ...v,
        deltaTotal: deltaByStore.get(v.idStore) ?? null,
      }));
  }, [visits, storeDeltas]);

  const handleSort = (key: CitySortKey) => {
    if (sortKey === key) setSortAsc((prev) => !prev);
    else {
      setSortKey(key);
      setSortAsc(key === 'label');
    }
  };

  if (visits.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
        <p className="text-sm font-semibold text-slate-900 mb-1">Tidak ada kunjungan yang sesuai filter</p>
        <p className="text-xs text-slate-500 mb-4">
          Coba longgarkan filter kota, jenis store, status skor, atau rentang tanggal untuk melihat data.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-md cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Filter
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. EXECUTIVE SCORECARD STRIP (LOOKER STUDIO STYLE) */}
      <section aria-label="Executive Scorecard Strip" className="space-y-2.5">
        {/* Row 1: Overall Index + 4 Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Overall Score Card */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-w-0 sm:col-span-2 lg:col-span-1">
            <div className={`h-1 w-full ${getBandTopBarClass(kpis.overallBand)}`} />
            <div className="p-3.5 flex flex-col justify-between flex-1">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 leading-tight">
                  Overall Score
                  <InfoNode glossaryKey="overall" size="xs" />
                </span>
                <span className={`text-[10px] font-semibold whitespace-nowrap ${getBandTextClass(kpis.overallBand)}`}>
                  {getBandShortLabel(kpis.overallBand)}
                </span>
              </div>
              <div className="my-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                  {formatScore(kpis.overallAvg)}
                </span>
                <span className="text-xs text-slate-400 tabular-nums">/ 100</span>
              </div>
              {/* Clickable Score Band Cross-Filter */}
              <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-100">
                {(
                  [
                    ['Excellent', 'Exc', kpis.excellentCount, 'text-emerald-700 hover:bg-emerald-50 border-emerald-200', 'bg-emerald-700 text-white border-emerald-700'],
                    ['Good / Stabil', 'Stabil', kpis.stableCount, 'text-amber-700 hover:bg-amber-50 border-amber-200', 'bg-amber-600 text-white border-amber-600'],
                    ['Priority Action', 'Priority', kpis.priorityCount, 'text-red-700 hover:bg-red-50 border-red-200', 'bg-red-600 text-white border-red-600'],
                  ] as [ScoreBand, string, number, string, string][]
                ).map(([band, short, count, idleCls, activeCls]) => {
                  const isActive = activeScoreBand === band;
                  return (
                    <button
                      key={band}
                      type="button"
                      onClick={() => onToggleScoreBand(isActive ? '' : band)}
                      title={`Filter kunjungan dengan kategori ${band}`}
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border transition-colors tabular-nums cursor-pointer ${
                        isActive ? activeCls : `bg-white ${idleCls}`
                      }`}
                    >
                      {count} {short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4 Pillar Scorecards */}
          {pillarSummaries.map((p) => (
            <div key={p.key} className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-w-0">
              <div className={`h-1 w-full ${getBandTopBarClass(p.band)}`} />
              <div className="p-3.5 flex flex-col justify-between flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 leading-tight min-w-0" title={p.label}>
                    <span className="truncate">{p.label}</span>
                    <InfoNode glossaryKey={p.key} size="xs" />
                  </span>
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  />
                </div>
                <div className="my-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                    {formatScore(p.score100)}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    ({p.avg5 !== null ? p.avg5.toFixed(1) : '—'}/5)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] pt-1 border-t border-slate-100 tabular-nums">
                  <span className={`font-semibold ${getBandTextClass(p.band)}`}>
                    {p.band === 'Good / Stabil' ? 'Stabil' : p.band === 'Priority Action' ? 'Priority' : p.band ?? 'N/A'}
                  </span>
                  <span className="text-slate-400">
                    n={p.validCount}{p.naCount > 0 ? ` · N/A=${p.naCount}` : ''}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Row 2: Slim Coverage & Progress Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Total Kunjungan
              <InfoNode glossaryKey="totalVisits" size="xs" />
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 tabular-nums">{visits.length}</span>
              <span className="text-[11px] text-slate-400">respons</span>
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums mt-0.5">
              Indikator terlemah: {kpis.weakest?.shortLabel ?? '—'} ({formatScore(kpis.weakest?.score100 ?? null)})
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Total Store Unik
              <InfoNode glossaryKey="uniqueStores" size="xs" />
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 tabular-nums">{kpis.uniqueStores}</span>
              <span className="text-[11px] text-slate-400">toko</span>
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums mt-0.5">
              {relevantDeltas.length} store memiliki &gt;1 kunjungan
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Priority Watchlist
              <InfoNode glossaryKey="priorityWatchlist" size="xs" />
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className={`text-xl font-bold tabular-nums ${kpis.priorityActionStores > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                {kpis.priorityActionStores}
              </span>
              <span className="text-[11px] text-slate-400">store</span>
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums mt-0.5">
              {kpis.belowTargetStores} skor &lt;70 · sisanya indikator ≤2
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Rata-rata Δ K2 vs K1
              <InfoNode glossaryKey="avgDelta" size="xs" />
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-xl font-bold tabular-nums ${
                  kpis.avgDelta === null
                    ? 'text-slate-400'
                    : kpis.avgDelta > 2
                      ? 'text-emerald-700'
                      : kpis.avgDelta < -2
                        ? 'text-red-600'
                        : 'text-slate-700'
                }`}
              >
                {formatDelta(kpis.avgDelta)}
              </span>
              {kpis.avgDelta !== null &&
                (kpis.avgDelta > 2 ? (
                  <TrendingUp className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                ) : kpis.avgDelta < -2 ? (
                  <TrendingDown className="w-4 h-4 text-red-600" aria-hidden="true" />
                ) : (
                  <Minus className="w-4 h-4 text-slate-400" aria-hidden="true" />
                ))}
            </div>
            <span className="text-[10px] text-slate-500 tabular-nums mt-0.5">
              <span className="text-emerald-700 font-medium">{kpis.improvedStores}↑</span>
              {' · '}
              <span className="text-slate-500">{kpis.stableDeltaStores}→</span>
              {' · '}
              <span className="text-red-600 font-medium">{kpis.declinedStores}↓</span>
              {' '}({relevantDeltas.length} store)
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-w-0 col-span-2 sm:col-span-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              Kelengkapan Foto
              <InfoNode glossaryKey="photoCompleteness" size="xs" />
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 tabular-nums">
                {kpis.avgPhotoCompleteness !== null ? `${Math.round(kpis.avgPhotoCompleteness)}%` : '—'}
              </span>
              <span className="text-[10px] text-slate-400">(non-skor)</span>
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums mt-0.5">
              {kpis.totalPhotosInView} foto kunjungan · {totalCuratedPhotos} terkurasi
            </span>
          </div>
        </div>
      </section>

      {/* TREND PENILAIAN STORE PER TANGGAL KUNJUNGAN */}
      <ScoreTrendChart
        visits={trendVisits}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        activeStoreName={activeStoreName}
      />

      {/* 2. DIAGNOSTIC RANKING + 3. 100% STACKED SCALE DISTRIBUTION */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Diagnostic Ranking Chart (14 Indicators) */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Peringkat Diagnostik 14 Indikator (0–100)
                <InfoNode glossaryKey="diagnosticRanking" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Terendah ke tertinggi dengan garis rata-rata keseluruhan ({formatScore(kpis.overallAvg)}) & target Excellent (85)
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px]">
              <button
                type="button"
                onClick={() => setBarColorMode('band')}
                className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  barColorMode === 'band' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Warna Ambang
              </button>
              <button
                type="button"
                onClick={() => setBarColorMode('pillar')}
                className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  barColorMode === 'pillar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                4 Pilar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-600 mb-3">
            {barColorMode === 'band' ? (
              <>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-700 inline-block" /> Excellent (≥85)</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" /> Stabil (70–84.9)</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-700 inline-block" /> Priority (&lt;70)</span>
              </>
            ) : (
              (Object.keys(PILLAR_META) as PillarKey[]).map((pk) => (
                <span key={pk} className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: PILLAR_META[pk].color }}
                    aria-hidden="true"
                  />
                  {PILLAR_META[pk].shortLabel}
                </span>
              ))
            )}
            <span className="inline-flex items-center gap-1 ml-auto text-slate-500">
              <span className="w-3 border-t-2 border-dashed border-slate-900 inline-block" /> Rata²
              <span className="w-3 border-t-2 border-dashed border-emerald-700 inline-block ml-1.5" /> 85
            </span>
          </div>

          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={kpis.sortedIndicators}
                layout="vertical"
                margin={{ top: 20, right: 16, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  width={118}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={false}
                />
                {kpis.overallAvg !== null && (
                  <ReferenceLine
                    x={kpis.overallAvg}
                    stroke="#0F172A"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: `Avg ${kpis.overallAvg.toFixed(1)}`,
                      position: 'top',
                      fill: '#0F172A',
                      fontSize: 10,
                      fontWeight: 600,
                      textAnchor: 'end',
                      dx: -4,
                    }}
                  />
                )}
                <ReferenceLine
                  x={85}
                  stroke="#15803D"
                  strokeDasharray="3 3"
                  strokeWidth={1.25}
                  label={{
                    value: 'Target 85',
                    position: 'top',
                    fill: '#15803D',
                    fontSize: 10,
                    fontWeight: 600,
                    textAnchor: 'start',
                    dx: 4,
                  }}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as IndicatorDistributionRow;
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-lg p-3 text-xs min-w-[220px]">
                        <p className="font-semibold text-slate-900">{d.label}</p>
                        <p className="text-[11px] text-slate-500 mb-1.5 tabular-nums">
                          {d.pillarLabel} · n = {d.validCount}{d.naCount > 0 ? ` · N/A = ${d.naCount}` : ''}
                        </p>
                        <div className="space-y-0.5 tabular-nums text-slate-700">
                          <p>
                            Skor Index:{' '}
                            <span className="font-mono font-semibold text-slate-900">
                              {formatScore(d.score100)} / 100
                            </span>{' '}
                            ({d.avg5 !== null ? `${d.avg5.toFixed(1)}/5` : '—'})
                          </p>
                          <p>
                            % Top-Box (Skor 5):{' '}
                            <span className="font-mono font-semibold text-emerald-700">{d.topBoxPct}%</span>
                          </p>
                          <p>
                            % Skor Rendah (1–2):{' '}
                            <span className={`font-mono font-semibold ${d.bottomTwoPct > 0 ? 'text-red-600' : 'text-slate-500'}`}>
                              {d.bottomTwoPct}%
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="score100" radius={[0, 3, 3, 0]} barSize={16} isAnimationActive={false}>
                  {kpis.sortedIndicators.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={barColorMode === 'band' ? getThresholdColor(entry.score100) : entry.pillarColor}
                    />
                  ))}
                  <LabelList
                    dataKey="score100"
                    position="insideRight"
                    offset={8}
                    formatter={(val) => (typeof val === 'number' ? val.toFixed(1) : val)}
                    style={{ fontSize: 10.5, fontWeight: 700, fill: '#FFFFFF', fontFamily: 'IBM Plex Mono, monospace' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 100% Stacked Horizontal Bar Chart (1-5 Distribution) */}
        <ScaleDistributionChart distributions={indicatorDistributions} />
      </div>

      {/* 4. STORE × INDICATOR HEATMAP MATRIX */}
      <StoreHeatmapMatrix visits={visits} onSelectStore={onSelectStore} />

      {/* 5. SEGMENT COMPARISON MATRIX (PER KOTA CLICKABLE + FLAGSHIP VS STORE GROUPED BAR) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Per Kota Heatmap (click row to cross-filter) */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Matriks Performa per Kota
                <InfoNode glossaryKey="cityMatrix" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik baris kota untuk cross-filter seluruh dasbor · Klik header kolom untuk urutkan
              </p>
            </div>
            {activeCities.length > 0 && (
              <span className="text-[11px] font-medium text-orange-700 tabular-nums">
                {activeCities.length} kota dipilih
              </span>
            )}
          </div>

          <div className="overflow-auto flex-1 max-h-[340px] border border-slate-200 rounded-md">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
                <tr className="text-slate-600 font-medium">
                  {(
                    [
                      ['label', 'Kota', 'text-left'],
                      ['count', 'n', 'text-right'],
                      ['overall', 'Index', 'text-right'],
                      ['readiness', 'Readiness', 'text-right'],
                      ['cleanliness', 'Bersih', 'text-right'],
                      ['display', 'Display', 'text-right'],
                      ['service', 'Staf', 'text-right'],
                    ] as [CitySortKey, string, string][]
                  ).map(([key, label, align]) => (
                    <th key={key} className={`px-2.5 py-2 whitespace-nowrap ${align}`}>
                      <button
                        type="button"
                        onClick={() => handleSort(key)}
                        className="inline-flex items-center gap-0.5 hover:text-slate-900 cursor-pointer font-medium"
                      >
                        {label}
                        {sortKey === key &&
                          (sortAsc ? (
                            <ArrowUp className="w-3 h-3 text-orange-600" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-orange-600" aria-hidden="true" />
                          ))}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cityRows.map((row) => {
                  const selected = activeCities.includes(row.label);
                  return (
                    <tr
                      key={row.label}
                      onClick={() => onToggleCity(row.label)}
                      className={`cursor-pointer transition-colors ${
                        selected ? 'bg-orange-50/80 ring-1 ring-inset ring-orange-300' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-2.5 py-2 font-medium text-slate-900 whitespace-nowrap">
                        <span className={selected ? 'text-orange-800 font-semibold' : ''}>{row.label}</span>
                        <span className="text-[10px] font-normal text-slate-400 ml-1.5 tabular-nums">
                          {row.storeCount}st
                        </span>
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-500 tabular-nums">{row.count}</td>
                      <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${getScore100CellClass(row.overall)}`}>
                        {formatScore(row.overall)}
                      </td>
                      <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${getScore100CellClass(row.readiness)}`}>
                        {formatScore(row.readiness)}
                      </td>
                      <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${getScore100CellClass(row.cleanliness)}`}>
                        {formatScore(row.cleanliness)}
                      </td>
                      <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${getScore100CellClass(row.display)}`}>
                        {formatScore(row.display)}
                      </td>
                      <td className={`px-2.5 py-2 text-right font-mono tabular-nums ${getScore100CellClass(row.service)}`}>
                        {formatScore(row.service)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 inline-block" /> ≥ 90</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-50 border border-emerald-200 inline-block" /> 85–89</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-50 border border-amber-200 inline-block" /> 70–84.9</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-200 inline-block" /> &lt; 70</span>
          </div>
        </section>

        {/* Flagship vs Store Grouped Bar Chart */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Perbandingan Flagship vs Store
                <InfoNode glossaryKey="storeTypeComparison" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik kategori jenis store atau batang grafik untuk cross-filter
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {storeTypeGroupedData.map((row) => {
                const selected = activeStoreTypes.includes(row.jenis);
                return (
                  <button
                    key={row.jenis}
                    type="button"
                    onClick={() => onToggleStoreType(row.jenis)}
                    className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors tabular-nums cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {row.jenis} ({row.n})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={storeTypeGroupedData}
                margin={{ top: 18, right: 16, left: -12, bottom: 4 }}
                onClick={(state) => {
                  const label = state?.activeLabel;
                  if (typeof label === 'string') {
                    onToggleStoreType(label as StoreType);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="jenis" tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <ReferenceLine y={85} stroke="#15803D" strokeDasharray="3 3" />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E2E8F0' }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                <Bar dataKey="Overall" fill="#0F172A" radius={[3, 3, 0, 0]} maxBarSize={28} cursor="pointer" isAnimationActive={false}>
                  <LabelList dataKey="Overall" position="top" style={{ fontSize: 10, fontWeight: 600, fill: '#0F172A', fontFamily: 'IBM Plex Mono, monospace' }} />
                </Bar>
                <Bar dataKey="Readiness" fill="#4F46E5" radius={[3, 3, 0, 0]} maxBarSize={24} cursor="pointer" isAnimationActive={false} />
                <Bar dataKey="Kebersihan" fill={PILLAR_META.cleanliness.color} radius={[3, 3, 0, 0]} maxBarSize={24} cursor="pointer" isAnimationActive={false} />
                <Bar dataKey="Display & VM" fill={PILLAR_META.display.color} radius={[3, 3, 0, 0]} maxBarSize={24} cursor="pointer" isAnimationActive={false} />
                <Bar dataKey="Stok & Staf" fill={PILLAR_META.service.color} radius={[3, 3, 0, 0]} maxBarSize={24} cursor="pointer" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 6. TRAFFIC / TIME / QUEUE + PRIORITY WATCHLIST */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Traffic, Time-of-Day & Queue Time Impact */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Dampak Traffic, Jam & Antrean Kasir
                <InfoNode glossaryKey="trafficContext" />
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {contextView === 'queue'
                  ? 'Distribusi estimasi waktu antre kasir pada seluruh kunjungan'
                  : 'Perbandingan Overall Index, Kebersihan & Proaktivitas Staf'}
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-xs">
              {([
                ['traffic', 'Traffic'],
                ['time', 'Jam'],
                ['queue', 'Antrean'],
              ] as [ContextView, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setContextView(id)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    contextView === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {contextView === 'queue' ? (
                <BarChart data={queueChartData} margin={{ top: 16, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    formatter={(val, _name, item) => [`${val} kunjungan (${item.payload.Persen}%)`, 'Jumlah']}
                    contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E2E8F0' }}
                  />
                  <Bar dataKey="Jumlah" fill="#EA580C" radius={[4, 4, 0, 0]} barSize={46} isAnimationActive={false}>
                    <LabelList
                      dataKey="Jumlah"
                      position="top"
                      style={{ fontSize: 11, fontWeight: 600, fill: '#334155', fontFamily: 'IBM Plex Mono, monospace' }}
                    />
                  </Bar>
                </BarChart>
              ) : (
                <BarChart
                  data={contextView === 'traffic' ? trafficChartData : timeChartData}
                  margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E2E8F0' }} />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                  <Bar dataKey="Overall" fill="#0F172A" radius={[3, 3, 0, 0]} barSize={18} isAnimationActive={false} />
                  <Bar dataKey="Kebersihan" fill="#0284C7" radius={[3, 3, 0, 0]} barSize={18} isAnimationActive={false} />
                  <Bar dataKey="Staf Proaktif" fill="#16A34A" radius={[3, 3, 0, 0]} barSize={18} isAnimationActive={false} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        {/* Priority Watchlist Top 10 */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Priority Watchlist (10 Skor Terendah)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris store untuk membuka Profil Store & Verifikasi Foto Lapangan
            </p>
          </div>

          <div className="overflow-auto flex-1 max-h-[300px] border border-slate-200 rounded-md">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="text-left px-3 py-2">Store & Konteks</th>
                  <th className="text-right px-2 py-2 whitespace-nowrap">Index</th>
                  <th className="text-right px-2 py-2 whitespace-nowrap">Delta</th>
                  <th className="text-right px-2 py-2 whitespace-nowrap">Status</th>
                  <th className="w-7 px-2 py-2" aria-label="Buka profil" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {watchlist.map((v) => (
                  <tr
                    key={v.visitId}
                    onClick={() => onSelectStore(v.idStore, v.visitId)}
                    className="hover:bg-orange-50/60 transition-colors cursor-pointer group"
                  >
                    <td className="px-3 py-2 min-w-0">
                      <div className="font-medium text-slate-900 truncate max-w-[240px] group-hover:text-orange-700">
                        {v.namaStoreBaku}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate tabular-nums">
                        {v.kotaBaku} · {v.siklusKunjungan} · {v.tanggalDisplay}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatScore(v.overallIndex)}
                    </td>
                    <td
                      className={`px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap ${
                        v.deltaTotal === null
                          ? 'text-slate-300'
                          : v.deltaTotal > 2
                            ? 'text-emerald-700'
                            : v.deltaTotal < -2
                              ? 'text-red-600 font-semibold'
                              : 'text-slate-500'
                      }`}
                    >
                      {formatDelta(v.deltaTotal)}
                    </td>
                    <td className="px-2 py-2 text-right whitespace-nowrap">
                      <span
                        className={`text-[11px] font-medium ${
                          v.scoreBand === 'Excellent'
                            ? 'text-emerald-700'
                            : v.scoreBand === 'Good / Stabil'
                              ? 'text-amber-700'
                              : 'text-red-600'
                        }`}
                      >
                        {v.scoreBand === 'Priority Action' ? 'Priority' : v.scoreBand === 'Good / Stabil' ? 'Stabil' : 'Excellent'}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right">
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-orange-600" aria-hidden="true" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
