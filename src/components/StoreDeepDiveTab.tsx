import React, { useEffect, useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Camera, ExternalLink, FolderOpen, AlertCircle } from 'lucide-react';
import { FieldPhoto, PillarKey, VisitRecord } from '../types/immersion';
import {
  formatScore,
  INDICATORS,
  ISSUE_KEYWORD_THEMES,
  PILLAR_META,
  STANDARD_PHOTO_CATEGORIES,
} from '../utils/scoring';
import { SafeImage } from './SafeImage';
import { InfoNode } from './InfoNode';
import { computeVisitIndicatorSummary, IndicatorSummaryMode } from '../utils/scoringStats';

interface StoreDeepDiveTabProps {
  allVisits: VisitRecord[];
  selectedStoreId: string;
  selectedVisitId: string;
  onChangeStore: (storeId: string) => void;
  onChangeVisit: (visitId: string) => void;
  onOpenLightbox: (photos: FieldPhoto[], index: number, storeName: string) => void;
}

export const StoreDeepDiveTab: React.FC<StoreDeepDiveTabProps> = ({
  allVisits,
  selectedStoreId,
  selectedVisitId,
  onChangeStore,
  onChangeVisit,
  onOpenLightbox,
}) => {
  const [photoCategory, setPhotoCategory] = useState<string>('Semua');
  const [indicatorSummaryMode, setIndicatorSummaryMode] = useState<IndicatorSummaryMode>('average');

  const storeOptions = useMemo(() => {
    const map = new Map<string, { idStore: string; name: string; city: string; count: number; latestScore: number | null }>();
    for (const v of allVisits) {
      const existing = map.get(v.idStore);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(v.idStore, {
          idStore: v.idStore,
          name: v.namaStoreBaku,
          city: v.kotaBaku,
          count: 1,
          latestScore: v.overallIndex,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [allVisits]);

  const effectiveStoreId = selectedStoreId || storeOptions[0]?.idStore || '';

  const storeVisits = useMemo(() => {
    return allVisits
      .filter((v) => v.idStore === effectiveStoreId)
      .sort((a, b) => {
        if (a.tanggalTimestamp !== b.tanggalTimestamp) return a.tanggalTimestamp - b.tanggalTimestamp;
        return a.submittedAtRaw.localeCompare(b.submittedAtRaw);
      });
  }, [allVisits, effectiveStoreId]);

  const activeVisit = useMemo(() => {
    if (selectedVisitId) {
      const found = storeVisits.find((v) => v.visitId === selectedVisitId);
      if (found) return found;
    }
    return storeVisits[storeVisits.length - 1] ?? null;
  }, [storeVisits, selectedVisitId]);

  useEffect(() => {
    setPhotoCategory('Semua');
  }, [activeVisit?.visitId]);

  const radarData = useMemo(() => {
    if (!activeVisit) return [];
    return (Object.keys(PILLAR_META) as PillarKey[]).map((pk) => ({
      pillar: PILLAR_META[pk].shortLabel,
      fullLabel: PILLAR_META[pk].label,
      score: activeVisit.pillarScores[pk] ?? 0,
      fullMark: 100,
    }));
  }, [activeVisit]);

  const filteredPhotos = useMemo(() => {
    if (!activeVisit) return [];
    if (photoCategory === 'Semua') return activeVisit.photos;
    return activeVisit.photos.filter((p) => p.kategoriFoto === photoCategory);
  }, [activeVisit, photoCategory]);

  const availableCategories = useMemo(() => {
    if (!activeVisit) return [];
    const set = new Set(activeVisit.photos.map((p) => p.kategoriFoto));
    const ordered = STANDARD_PHOTO_CATEGORIES.filter((c) => set.has(c));
    const extras = Array.from(set).filter((c) => !ordered.includes(c));
    return ['Semua', ...ordered, ...extras];
  }, [activeVisit]);

  const indicatorSummary = useMemo(() => {
    if (!activeVisit) return null;
    return computeVisitIndicatorSummary(activeVisit.scores);
  }, [activeVisit]);

  if (!activeVisit) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-500">
        Pilih store untuk melihat profil lengkap dan galeri dokumentasi lapangan.
      </div>
    );
  }

  const scoreTone =
    activeVisit.scoreBand === 'Excellent'
      ? 'text-emerald-700'
      : activeVisit.scoreBand === 'Good / Stabil'
        ? 'text-amber-700'
        : 'text-red-600';

  return (
    <div className="space-y-5">
      {/* Selector & Visit Switcher */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label htmlFor="deepdive-store-select" className="block text-[11px] font-medium text-slate-500 mb-1">
              Pilih Store ({storeOptions.length} store tersedia)
            </label>
            <select
              id="deepdive-store-select"
              value={effectiveStoreId}
              onChange={(e) => {
                onChangeStore(e.target.value);
                onChangeVisit('');
              }}
              className="w-full max-w-xl px-3 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              {storeOptions.map((s) => (
                <option key={s.idStore} value={s.idStore}>
                  {s.name} ({s.idStore} · {s.count}x)
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
              {activeVisit.idStore} · {activeVisit.kotaBaku} · {activeVisit.jenisStore} · Traffic: {activeVisit.trafficLevel} · Antre: {activeVisit.queueBucket}
              {activeVisit.isUnmapped ? ' · New / Pending Mapping' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={activeVisit.driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Buka Folder Drive Store
              <ExternalLink className="w-3 h-3 opacity-80" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Visit Cycle Tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-slate-100">
          <span className="text-xs text-slate-500 mr-1">Kunjungan:</span>
          {storeVisits.map((v) => {
            const isSelected = v.visitId === activeVisit.visitId;
            return (
              <button
                key={v.visitId}
                type="button"
                onClick={() => onChangeVisit(v.visitId)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {v.siklusKunjungan} · {v.tanggalDisplay} ({formatScore(v.overallIndex)})
              </button>
            );
          })}
        </div>
      </section>

      {/* Scorecard + Qualitative Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Overall + Radar Chart */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Skor 4 Pilar Store
                <InfoNode glossaryKey="overall" size="xs" />
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{activeVisit.siklusKunjungan} · {activeVisit.jamKunjungan} ({activeVisit.tanggalDisplay})</p>
            </div>
            <div className="text-right">
              <div className={`text-3xl font-bold font-mono tabular-nums leading-none ${scoreTone}`}>
                {formatScore(activeVisit.overallIndex)}
              </div>
              <p className={`text-[11px] font-medium mt-1 ${scoreTone}`}>
                {activeVisit.scoreBand || 'N/A'}
              </p>
            </div>
          </div>

          <div className="h-[250px] w-full my-1">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="74%">
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 11, fill: '#334155' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Radar
                  name="Skor Pilar"
                  dataKey="score"
                  stroke="#EA580C"
                  fill="#EA580C"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Tooltip formatter={(val) => [`${val} / 100`, 'Skor']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            {(Object.keys(PILLAR_META) as PillarKey[]).map((pk) => {
              const val = activeVisit.pillarScores[pk];
              const pct = val ?? 0;
              return (
                <div key={pk} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      {PILLAR_META[pk].label}
                      <InfoNode glossaryKey={pk} size="xs" />
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">{formatScore(val)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: PILLAR_META[pk].color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Qualitative Field Note + 14 Indicators */}
        <div className="lg:col-span-7 space-y-4 flex flex-col">
          {/* Qualitative Insight Box */}
          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-semibold text-slate-900">Insight Kunci (Catatan Lapangan Observer)</h2>
              {activeVisit.keywordTags.length > 0 && (
                <span className="text-[11px] text-slate-500">
                  Tema: {activeVisit.keywordTags.map((id) => ISSUE_KEYWORD_THEMES.find((t) => t.id === id)?.label).filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-200 rounded-md p-3.5">
              {activeVisit.insightKunci || 'Observer tidak menyertakan catatan kualitatif untuk kunjungan ini.'}
            </p>
          </section>

          {/* 14 Indicator Details */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                Rincian 14 Indikator Kunjungan
                <InfoNode glossaryKey="indicatorSummaryOverall" size="xs" />
              </h2>
              <div
                className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-medium"
                role="group"
                aria-label="Mode perhitungan overall 14 indikator"
              >
                <button
                  type="button"
                  onClick={() => setIndicatorSummaryMode('average')}
                  aria-pressed={indicatorSummaryMode === 'average'}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    indicatorSummaryMode === 'average'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Average
                </button>
                <button
                  type="button"
                  onClick={() => setIndicatorSummaryMode('median')}
                  aria-pressed={indicatorSummaryMode === 'median'}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    indicatorSummaryMode === 'median'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Median
                </button>
              </div>
            </div>

            {indicatorSummary && (() => {
              const isAvg = indicatorSummaryMode === 'average';
              const activeVal5 = isAvg ? indicatorSummary.average5 : indicatorSummary.median5;
              const activeVal100 = isAvg ? indicatorSummary.average100 : indicatorSummary.median100;
              const activeBand = isAvg ? indicatorSummary.averageBand : indicatorSummary.medianBand;
              const altLabel = isAvg ? 'Median' : 'Average';
              const altVal5 = isAvg ? indicatorSummary.median5 : indicatorSummary.average5;
              const format5 = (v: number | null) =>
                v === null ? 'N/A' : `${Number.isInteger(v) ? v.toFixed(1) : v.toFixed(2).replace(/0$/, '')}/5`;
              const bandTone =
                activeBand === 'Excellent'
                  ? 'text-emerald-700'
                  : activeBand === 'Good / Stabil'
                    ? 'text-amber-700'
                    : activeBand === 'Priority Action'
                      ? 'text-red-600'
                      : 'text-slate-500';
              const borderTone =
                activeBand === 'Excellent'
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : activeBand === 'Good / Stabil'
                    ? 'border-amber-200 bg-amber-50/50'
                    : activeBand === 'Priority Action'
                      ? 'border-red-200 bg-red-50/50'
                      : 'border-slate-200 bg-slate-50';

              return (
                <div className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 mb-3.5 ${borderTone}`}>
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="text-[11px] font-medium text-slate-600">
                      Overall Score ({isAvg ? 'Average' : 'Median'}):
                    </span>
                    <span className={`text-lg font-bold font-mono tabular-nums leading-none ${bandTone}`}>
                      {format5(activeVal5)}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {activeVal100 !== null ? `· ${formatScore(activeVal100)} / 100` : ''}
                    </span>
                    {activeBand && (
                      <span className={`text-[11px] font-semibold ${bandTone}`}>
                        · {activeBand}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
                    <span>
                      {altLabel}: <strong className="font-mono font-semibold text-slate-700">{format5(altVal5)}</strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">|</span>
                    <span>
                      {indicatorSummary.validCount}/{indicatorSummary.totalCount} valid
                      {indicatorSummary.naCount > 0 ? ` · ${indicatorSummary.naCount} N/A` : ''}
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {INDICATORS.map((ind) => {
                const sc = activeVisit.scores[ind.key];
                const rawVal = activeVisit.rawIndicators[ind.key] || '-';
                const colorClass =
                  sc === null
                    ? 'text-slate-400'
                    : sc >= 5
                      ? 'text-emerald-700 font-semibold'
                      : sc >= 4
                        ? 'text-slate-900 font-semibold'
                        : sc === 3
                          ? 'text-amber-700 font-semibold'
                          : 'text-red-600 font-bold';
                return (
                  <div
                    key={ind.key}
                    className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1 font-medium text-slate-800 max-w-full">
                        <span className="truncate">{ind.label}</span>
                        <InfoNode glossaryKey={ind.key} size="xs" />
                      </p>
                      <p className="text-[11px] text-slate-400 truncate" title={rawVal}>
                        {rawVal}
                      </p>
                    </div>
                    <span className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${colorClass}`}>
                      {sc !== null ? `${sc}/5` : 'N/A'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Categorized Field Photo Gallery */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-slate-500" aria-hidden="true" />
              Galeri Bukti Foto Lapangan ({activeVisit.photos.length} foto)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Sumber: {activeVisit.photoSourceTier} · Kelengkapan foto utama: {activeVisit.kelengkapanFotoPct !== null ? `${Math.round(activeVisit.kelengkapanFotoPct)}%` : '—'}
            </p>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          {availableCategories.map((cat) => {
            const count =
              cat === 'Semua'
                ? activeVisit.photos.length
                : activeVisit.photos.filter((p) => p.kategoriFoto === cat).length;
            const active = photoCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setPhotoCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Missing categories banner */}
        {activeVisit.kategoriBelumTerdokumentasi.length > 0 && (
          <div className="mb-4 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-medium">Kategori Belum Terdokumentasi: </span>
              <span>{activeVisit.kategoriBelumTerdokumentasi.join(', ')}</span>
            </div>
          </div>
        )}

        {/* Photo Grid */}
        {filteredPhotos.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
            Belum ada foto lapangan pada kategori ini.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredPhotos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenLightbox(filteredPhotos, idx, activeVisit.namaStoreBaku)}
                className="group text-left bg-white border border-slate-200 hover:border-orange-500 rounded-md overflow-hidden transition-colors cursor-pointer flex flex-col"
              >
                <SafeImage
                  src={photo.urlGambar}
                  fallbackLinkUrl={photo.urlFoto}
                  alt={`${photo.kategoriFoto} - ${photo.namaFile}`}
                  label={photo.kategoriFoto}
                  containerClassName="aspect-[4/3] w-full"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 truncate group-hover:text-orange-700">
                      {photo.kategoriFoto}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {photo.keteranganFoto || photo.namaFile}
                    </p>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-1">
                    {photo.tier}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
