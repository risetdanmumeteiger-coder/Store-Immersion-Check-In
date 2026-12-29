import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { VisitRecord } from '../types/immersion';
import { formatScore, ISSUE_KEYWORD_THEMES } from '../utils/scoring';
import { WordCloudSection } from './WordCloudSection';

interface InsightsTabProps {
  /** Visits currently matching the global dashboard filters */
  visits: VisitRecord[];
  /** All visits from live dataset so the Wordcloud store selector can browse any store */
  allVisits: VisitRecord[];
  /** Active store synced from global filter or Store Deep-Dive selector */
  selectedStoreId: string;
  onChangeStore: (storeId: string) => void;
  onSelectStore: (storeId: string, visitId?: string) => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text: string, searchQuery: string): React.ReactNode {
  if (searchQuery.trim().length < 2) return text;
  const pattern = escapeRegExp(searchQuery.trim());

  try {
    const regex = new RegExp(`(${pattern})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return (
          <mark key={i} className="bg-orange-100 text-orange-900 px-0.5 rounded-sm font-medium">
            {part}
          </mark>
        );
      }
      return part;
    });
  } catch {
    return text;
  }
}

export const InsightsTab: React.FC<InsightsTabProps> = ({
  visits,
  allVisits,
  selectedStoreId,
  onChangeStore,
  onSelectStore,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Store dropdown options built from all loaded visits
  const storeOptions = useMemo(() => {
    const map = new Map<string, { idStore: string; name: string; city: string; count: number }>();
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
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [allVisits]);

  // If a specific store is selected inside Wordcloud/Insights, scope both Wordcloud & Verbatim feed to it;
  // otherwise follow the global dashboard filtered visits.
  const scopedVisits = useMemo(() => {
    if (selectedStoreId) {
      return allVisits.filter((v) => v.idStore === selectedStoreId);
    }
    return visits;
  }, [allVisits, visits, selectedStoreId]);

  const activeStoreName = useMemo(() => {
    if (!selectedStoreId) return '';
    return storeOptions.find((s) => s.idStore === selectedStoreId)?.name ?? '';
  }, [selectedStoreId, storeOptions]);

  const visitsWithNotes = useMemo(
    () => scopedVisits.filter((v) => v.insightKunci && v.insightKunci.trim() !== ''),
    [scopedVisits],
  );

  // Reset selected keyword when switching store so no stale word stays active
  useEffect(() => {
    setSearchQuery('');
  }, [selectedStoreId]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visitsWithNotes;
    return visitsWithNotes.filter((v) => {
      const hay = `${v.insightKunci} ${v.namaStoreBaku} ${v.kotaBaku}`.toLowerCase();
      return hay.includes(q);
    });
  }, [visitsWithNotes, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Dynamic Wordcloud from Mystery Shopper Voice (follows selected store) */}
      <WordCloudSection
        notes={visitsWithNotes.map((v) => v.insightKunci)}
        activeWord={searchQuery}
        onSelectWord={(w) => setSearchQuery(w)}
        storeOptions={storeOptions}
        selectedStoreId={selectedStoreId}
        activeStoreName={activeStoreName}
        onChangeStore={onChangeStore}
      />

      {/* Verbatim Feed with clean Search Bar (Issue Frequency Bar Chart removed as requested) */}
      <section className="space-y-3">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span>
              Menampilkan <span className="font-semibold text-slate-900">{filteredNotes.length}</span> catatan kualitatif
              {activeStoreName ? (
                <>
                  {' '}untuk <span className="font-semibold text-orange-700">{activeStoreName}</span>
                </>
              ) : (
                ' sesuai filter aktif'
              )}
            </span>
            {(searchQuery || selectedStoreId) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  if (selectedStoreId) onChangeStore('');
                }}
                className="text-orange-700 hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kata kunci, toko, atau kota..."
              className="w-full pl-9 pr-8 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian insight"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-xs text-slate-500">
            Tidak ada catatan lapangan yang cocok dengan pencarian atau store terpilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredNotes.map((v) => {
              const scoreColor =
                v.scoreBand === 'Excellent'
                  ? 'text-emerald-700'
                  : v.scoreBand === 'Good / Stabil'
                    ? 'text-amber-700'
                    : 'text-red-600';

              return (
                <article
                  key={v.visitId}
                  className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectStore(v.idStore, v.visitId)}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 hover:text-orange-700 transition-colors text-left cursor-pointer"
                        >
                          <span className="truncate">{v.namaStoreBaku}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
                        </button>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {v.kotaBaku} · {v.siklusKunjungan} · {v.tanggalDisplay} · {v.trafficLevel}
                        </p>
                      </div>
                      <span className={`font-mono text-sm font-bold tabular-nums shrink-0 ${scoreColor}`}>
                        {formatScore(v.overallIndex)}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-line">
                      {renderHighlightedText(v.insightKunci, searchQuery)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>
                      {v.keywordTags.length > 0
                        ? v.keywordTags
                            .map((id) => ISSUE_KEYWORD_THEMES.find((t) => t.id === id)?.label)
                            .filter(Boolean)
                            .join(' · ')
                        : 'Catatan umum'}
                    </span>
                    <span className="tabular-nums">{v.jamKunjungan} · Antre {v.queueBucket}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
