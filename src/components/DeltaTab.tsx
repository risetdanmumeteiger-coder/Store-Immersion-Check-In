import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  FieldPhoto,
  PillarKey,
  StoreDeltaRecord,
  VisitRecord,
} from '../types/immersion';
import {
  formatDelta,
  formatScore,
  naturalCompareFileName,
  PILLAR_META,
  STANDARD_PHOTO_CATEGORIES,
} from '../utils/scoring';
import { SafeImage } from './SafeImage';

interface DeltaTabProps {
  storeDeltas: StoreDeltaRecord[];
  activeStoreIds: Set<string>;
  onOpenLightbox: (photos: FieldPhoto[], index: number, storeName: string) => void;
  onJumpToStore: (storeId: string) => void;
}

function deltaTextClass(val: number | null): string {
  if (val === null) return 'text-slate-400';
  if (val > 2) return 'text-emerald-700 font-semibold';
  if (val < -2) return 'text-red-600 font-semibold';
  return 'text-slate-600';
}

export const DeltaTab: React.FC<DeltaTabProps> = ({
  storeDeltas,
  activeStoreIds,
  onOpenLightbox,
  onJumpToStore,
}) => {
  const [selectedDelta, setSelectedDelta] = useState<StoreDeltaRecord | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const visibleDeltas = useMemo(
    () => storeDeltas.filter((d) => activeStoreIds.has(d.idStore)),
    [storeDeltas, activeStoreIds],
  );

  const summary = useMemo(() => {
    const improved = visibleDeltas.filter((d) => d.classification === 'Membaik').length;
    const stable = visibleDeltas.filter((d) => d.classification === 'Stabil').length;
    const declined = visibleDeltas.filter((d) => d.classification === 'Menurun').length;
    return { total: visibleDeltas.length, improved, stable, declined };
  }, [visibleDeltas]);

  // Categories available in the selected store's previous vs latest visits
  const drawerCategories = useMemo(() => {
    if (!selectedDelta) return [];
    const set = new Set<string>();
    selectedDelta.previousVisit.photos.forEach((p) => set.add(p.kategoriFoto));
    selectedDelta.latestVisit.photos.forEach((p) => set.add(p.kategoriFoto));
    const ordered = STANDARD_PHOTO_CATEGORIES.filter((c) => set.has(c));
    const extras = Array.from(set).filter((c) => !ordered.includes(c));
    return ['Semua', ...ordered, ...extras];
  }, [selectedDelta]);

  const comparePhotosByCategory = useMemo(() => {
    if (!selectedDelta) return [];
    const prev = selectedDelta.previousVisit.photos;
    const next = selectedDelta.latestVisit.photos;
    const categoriesToShow =
      selectedCategory === 'Semua'
        ? drawerCategories.filter((c) => c !== 'Semua')
        : [selectedCategory];

    return categoriesToShow.map((cat) => ({
      category: cat,
      prevPhotos: prev
        .filter((p) => p.kategoriFoto === cat)
        .sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile)),
      nextPhotos: next
        .filter((p) => p.kategoriFoto === cat)
        .sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile)),
    }));
  }, [selectedDelta, selectedCategory, drawerCategories]);

  if (visibleDeltas.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
        <p className="text-sm font-semibold text-slate-900 mb-1">
          Tidak ada store dengan ≥ 2 kunjungan pada filter aktif
        </p>
        <p className="text-xs text-slate-500">
          Pastikan filter Siklus diset ke &ldquo;Semua&rdquo; agar perbandingan K1 vs K2 dapat ditampilkan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-medium text-slate-500">Total Store Multi-Visit</span>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.total}</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Memiliki ≥ 2 kunjungan tercatat</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-medium text-slate-500">Membaik (Δ &gt; +2.0)</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{summary.improved}</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Progres positif dibanding kunjungan awal</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-medium text-slate-500">Stabil (-2.0 s/d +2.0)</span>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{summary.stable}</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Konsisten di rentang toleransi</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-medium text-slate-500">Menurun (Δ &lt; -2.0)</span>
          <div className="text-2xl font-bold text-red-600 mt-1 tabular-nums">{summary.declined}</div>
          <p className="text-[11px] text-slate-500 mt-0.5">Memerlukan evaluasi tindak lanjut</p>
        </div>
      </section>

      {/* Dumbbell / Slope Comparison Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Dumbbell Progresi Skor (Kunjungan Sebelumnya vs Terbaru)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Diurutkan dari peningkatan terbesar hingga penurunan terdalam. Klik baris untuk membuka perbandingan foto.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-500 bg-white inline-block" aria-hidden="true" />
              Sebelumnya (K1)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" aria-hidden="true" />
              Terbaru (Membaik)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" aria-hidden="true" />
              Terbaru (Menurun)
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          {/* Scale axis header */}
          <div className="hidden sm:grid grid-cols-[288px_1fr_76px] gap-4 items-center px-2 pb-1 border-b border-slate-100 text-[11px] font-mono text-slate-400">
            <span>Store</span>
            <div className="flex justify-between">
              <span>50</span>
              <span>60</span>
              <span>70</span>
              <span>80</span>
              <span>90</span>
              <span>100</span>
            </div>
            <span className="text-right">Delta</span>
          </div>

          {visibleDeltas.map((d) => {
            const minAxis = 50;
            const maxAxis = 100;
            const clampPct = (v: number | null) => {
              if (v === null) return 0;
              return Math.max(0, Math.min(100, ((v - minAxis) / (maxAxis - minAxis)) * 100));
            };
            const p1 = clampPct(d.previousVisit.overallIndex);
            const p2 = clampPct(d.latestVisit.overallIndex);
            const left = Math.min(p1, p2);
            const width = Math.abs(p2 - p1);
            const lineColor =
              d.classification === 'Membaik'
                ? 'bg-emerald-500'
                : d.classification === 'Menurun'
                  ? 'bg-red-500'
                  : 'bg-slate-400';

            return (
              <button
                key={d.idStore}
                type="button"
                onClick={() => {
                  setSelectedDelta(d);
                  setSelectedCategory('Semua');
                }}
                className="w-full grid grid-cols-1 sm:grid-cols-[288px_1fr_76px] gap-2 sm:gap-4 items-center px-2 py-2.5 rounded-md hover:bg-slate-50 transition-colors text-left cursor-pointer group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 truncate group-hover:text-orange-700">
                    {d.namaStoreBaku}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {d.previousVisit.siklusKunjungan} → {d.latestVisit.siklusKunjungan} · {d.visitsCount}x visit
                  </p>
                </div>

                {/* Dumbbell track */}
                <div className="relative h-6 flex items-center">
                  <div className="w-full h-px bg-slate-200" />
                  {/* Grid ticks */}
                  {[0, 20, 40, 60, 80, 100].map((tick) => (
                    <div
                      key={tick}
                      className="absolute top-1.5 bottom-1.5 w-px bg-slate-100 pointer-events-none"
                      style={{ left: `${tick}%` }}
                    />
                  ))}
                  {/* Connecting bar */}
                  <div
                    className={`absolute h-1.5 rounded-full ${lineColor} opacity-80`}
                    style={{ left: `${left}%`, width: `${Math.max(width, 0.5)}%` }}
                  />
                  {/* Previous dot */}
                  <div
                    title={`${d.previousVisit.siklusKunjungan}: ${formatScore(d.previousVisit.overallIndex)}`}
                    className="absolute w-3.5 h-3.5 -ml-[7px] rounded-full bg-white border-2 border-slate-500 z-10"
                    style={{ left: `${p1}%` }}
                  />
                  {/* Latest dot */}
                  <div
                    title={`${d.latestVisit.siklusKunjungan}: ${formatScore(d.latestVisit.overallIndex)}`}
                    className={`absolute w-3.5 h-3.5 -ml-[7px] rounded-full border-2 border-white shadow-sm z-20 ${lineColor}`}
                    style={{ left: `${p2}%` }}
                  />
                </div>

                <div className="flex items-center justify-end gap-1 font-mono text-xs tabular-nums">
                  {d.classification === 'Membaik' && (
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                  {d.classification === 'Menurun' && (
                    <TrendingDown className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                  )}
                  <span className={deltaTextClass(d.deltaTotal)}>
                    {formatDelta(d.deltaTotal)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pillar-by-Pillar Delta Matrix Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Matriks Delta per Pilar (Kunjungan Sebelumnya → Terbaru)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik baris store untuk membuka panel perbandingan foto berdampingan berdasarkan kategori
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-xs border-collapse min-w-[980px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="text-left px-3 py-2.5 whitespace-nowrap">ID & Store</th>
                <th className="text-left px-2.5 py-2.5 whitespace-nowrap">Kota</th>
                <th className="text-left px-2.5 py-2.5 whitespace-nowrap">Tanggal K1 → K2</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Skor K1</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Skor K2</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Δ Total</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Δ Readiness</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Δ Kebersihan</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Δ Display</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Δ Stok & Staf</th>
                <th className="w-8 px-2" aria-label="Buka perbandingan" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDeltas.map((d) => (
                <tr
                  key={d.idStore}
                  onClick={() => {
                    setSelectedDelta(d);
                    setSelectedCategory('Semua');
                  }}
                  className="hover:bg-orange-50/60 transition-colors cursor-pointer group"
                >
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-slate-900 group-hover:text-orange-700">
                      {d.namaStoreBaku}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {d.idStore} · {d.jenisStore}
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 text-slate-600 whitespace-nowrap">{d.kotaBaku}</td>
                  <td className="px-2.5 py-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                    {d.previousVisit.tanggalDisplay} → {d.latestVisit.tanggalDisplay}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                    {formatScore(d.previousVisit.overallIndex)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatScore(d.latestVisit.overallIndex)}
                  </td>
                  <td className={`px-2.5 py-2.5 text-right font-mono tabular-nums ${deltaTextClass(d.deltaTotal)}`}>
                    {formatDelta(d.deltaTotal)}
                  </td>
                  <td className={`px-2.5 py-2.5 text-right font-mono tabular-nums ${deltaTextClass(d.deltaPillars.readiness)}`}>
                    {formatDelta(d.deltaPillars.readiness)}
                  </td>
                  <td className={`px-2.5 py-2.5 text-right font-mono tabular-nums ${deltaTextClass(d.deltaPillars.cleanliness)}`}>
                    {formatDelta(d.deltaPillars.cleanliness)}
                  </td>
                  <td className={`px-2.5 py-2.5 text-right font-mono tabular-nums ${deltaTextClass(d.deltaPillars.display)}`}>
                    {formatDelta(d.deltaPillars.display)}
                  </td>
                  <td className={`px-2.5 py-2.5 text-right font-mono tabular-nums ${deltaTextClass(d.deltaPillars.service)}`}>
                    {formatDelta(d.deltaPillars.service)}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-orange-600" aria-hidden="true" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Side-by-Side Visual Comparison Drawer */}
      {selectedDelta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Perbandingan visual ${selectedDelta.namaStoreBaku}`}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
          onClick={() => setSelectedDelta(null)}
        >
          <div
            className="w-full max-w-4xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-5 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-slate-500">
                  {selectedDelta.idStore} · {selectedDelta.kotaBaku} · {selectedDelta.visitsCount} kunjungan
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                  {selectedDelta.namaStoreBaku}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>{selectedDelta.previousVisit.siklusKunjungan} ({selectedDelta.previousVisit.tanggalDisplay})</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  <span>{selectedDelta.latestVisit.siklusKunjungan} ({selectedDelta.latestVisit.tanggalDisplay})</span>
                  <span>·</span>
                  <span className={deltaTextClass(selectedDelta.deltaTotal)}>
                    Δ {formatDelta(selectedDelta.deltaTotal)} ({selectedDelta.classification})
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedDelta.idStore;
                    setSelectedDelta(null);
                    onJumpToStore(id);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Buka Profil Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDelta(null)}
                  aria-label="Tutup panel perbandingan"
                  className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-6">
              {/* Score Comparison Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {([selectedDelta.previousVisit, selectedDelta.latestVisit] as VisitRecord[]).map((visit, idx) => (
                  <div key={visit.visitId} className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div>
                        <span className="text-[11px] font-medium text-slate-500">
                          {idx === 0 ? 'Kunjungan Sebelumnya' : 'Kunjungan Terbaru'}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-900">
                          {visit.siklusKunjungan} · {visit.tanggalDisplay}
                        </h4>
                        <p className="text-[11px] text-slate-500">Traffic: {visit.trafficLevel} · Antre: {visit.queueBucket}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                          {formatScore(visit.overallIndex)}
                        </span>
                        <p className="text-[11px] text-slate-500">/ 100</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 mb-3">
                      {(Object.keys(PILLAR_META) as PillarKey[]).map((pk) => (
                        <div key={pk} className="bg-white border border-slate-200 rounded p-2 text-center">
                          <div className="text-[10px] text-slate-500 truncate">{PILLAR_META[pk].shortLabel}</div>
                          <div className="text-xs font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                            {formatScore(visit.pillarScores[pk])}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="text-xs text-slate-700 leading-relaxed bg-white border border-slate-200 rounded p-2.5">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-1">Insight Kunci</span>
                      {visit.insightKunci || 'Tidak ada catatan kualitatif.'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Category Filter for Side-by-Side Photos */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h4 className="text-sm font-semibold text-slate-900">Perbandingan Foto Lapangan per Kategori</h4>
                  <div className="flex flex-wrap items-center gap-1">
                    {drawerCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                          selectedCategory === cat
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  {comparePhotosByCategory.map(({ category, prevPhotos, nextPhotos }) => (
                    <div key={category} className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between text-xs font-medium text-slate-800">
                        <span>{category}</span>
                        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {prevPhotos.length} foto K1 · {nextPhotos.length} foto K2
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                        {/* Prev photos */}
                        <div className="p-3">
                          <p className="text-[11px] text-slate-500 mb-2">
                            {selectedDelta.previousVisit.siklusKunjungan} · {selectedDelta.previousVisit.tanggalDisplay}
                          </p>
                          {prevPhotos.length === 0 ? (
                            <div className="h-36 bg-slate-50 border border-dashed border-slate-200 rounded flex items-center justify-center text-xs text-slate-400">
                              Tidak ada foto kategori ini
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {prevPhotos.map((p, idx) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => onOpenLightbox(prevPhotos, idx, `${selectedDelta.namaStoreBaku} (${selectedDelta.previousVisit.siklusKunjungan})`)}
                                  className="block w-full text-left rounded overflow-hidden border border-slate-200 hover:border-orange-500 transition-colors cursor-pointer"
                                >
                                  <SafeImage
                                    src={p.urlGambar}
                                    fallbackLinkUrl={p.urlFoto}
                                    alt={`${category} K1 - ${p.namaFile}`}
                                    containerClassName="h-32 w-full"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Latest photos */}
                        <div className="p-3">
                          <p className="text-[11px] text-slate-500 mb-2">
                            {selectedDelta.latestVisit.siklusKunjungan} · {selectedDelta.latestVisit.tanggalDisplay}
                          </p>
                          {nextPhotos.length === 0 ? (
                            <div className="h-36 bg-slate-50 border border-dashed border-slate-200 rounded flex items-center justify-center text-xs text-slate-400">
                              Tidak ada foto kategori ini
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {nextPhotos.map((p, idx) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => onOpenLightbox(nextPhotos, idx, `${selectedDelta.namaStoreBaku} (${selectedDelta.latestVisit.siklusKunjungan})`)}
                                  className="block w-full text-left rounded overflow-hidden border border-slate-200 hover:border-orange-500 transition-colors cursor-pointer"
                                >
                                  <SafeImage
                                    src={p.urlGambar}
                                    fallbackLinkUrl={p.urlFoto}
                                    alt={`${category} K2 - ${p.namaFile}`}
                                    containerClassName="h-32 w-full"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
