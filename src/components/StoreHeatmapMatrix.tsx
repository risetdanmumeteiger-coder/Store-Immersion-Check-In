import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Search, X } from 'lucide-react';
import { PillarKey, VisitRecord } from '../types/immersion';
import { formatScore, INDICATORS, PILLAR_META } from '../utils/scoring';
import { getScore100CellClass, getScore5CellClass } from '../utils/scoringStats';
import { InfoNode } from './InfoNode';

interface StoreHeatmapMatrixProps {
  visits: VisitRecord[];
  onSelectStore: (storeId: string, visitId?: string) => void;
}

type MatrixViewMode = 'compact' | 'detail';
type SortField = 'store' | 'city' | 'date' | 'overall' | PillarKey | string;

export const StoreHeatmapMatrix: React.FC<StoreHeatmapMatrixProps> = ({ visits, onSelectStore }) => {
  const [viewMode, setViewMode] = useState<MatrixViewMode>('compact');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('overall');
  const [sortAsc, setSortAsc] = useState(true); // Default: lowest score first so red cells surface immediately

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'store' || field === 'city' || field === 'overall');
    }
  };

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? visits.filter(
          (v) =>
            v.namaStoreBaku.toLowerCase().includes(q) ||
            v.idStore.toLowerCase().includes(q) ||
            v.kotaBaku.toLowerCase().includes(q) ||
            v.siklusKunjungan.toLowerCase().includes(q),
        )
      : visits;

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'store') {
        cmp = a.namaStoreBaku.localeCompare(b.namaStoreBaku, 'id');
      } else if (sortField === 'city') {
        cmp = a.kotaBaku.localeCompare(b.kotaBaku, 'id');
      } else if (sortField === 'date') {
        cmp = a.tanggalTimestamp - b.tanggalTimestamp;
      } else if (sortField === 'overall') {
        const av = a.overallIndex ?? (sortAsc ? 999 : -1);
        const bv = b.overallIndex ?? (sortAsc ? 999 : -1);
        cmp = av - bv;
      } else if (sortField in PILLAR_META) {
        const pk = sortField as PillarKey;
        const av = a.pillarScores[pk] ?? (sortAsc ? 999 : -1);
        const bv = b.pillarScores[pk] ?? (sortAsc ? 999 : -1);
        cmp = av - bv;
      } else {
        // Individual 1-5 indicator
        const av = a.scores[sortField] ?? (sortAsc ? 99 : -1);
        const bv = b.scores[sortField] ?? (sortAsc ? 99 : -1);
        cmp = av - bv;
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [visits, searchQuery, sortField, sortAsc]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? (
      <ArrowUp className="w-3 h-3 text-orange-600 inline ml-0.5 shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-orange-600 inline ml-0.5 shrink-0" aria-hidden="true" />
    );
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            Matriks Heatmap Store × {viewMode === 'compact' ? 'Overall & 4 Pilar' : 'Seluruh 14 Indikator'}
            <InfoNode glossaryKey="heatmapMatrix" />
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Menampilkan {rows.length} baris kunjungan · Sel abu-abu = N/A (tidak mengurangi rata-rata) · Klik baris untuk profil & foto
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Quick search */}
          <div className="relative w-52 sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari store, ID, atau kota..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian matriks"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Sort preset: newest */}
          <button
            type="button"
            onClick={() => {
              setSortField('date');
              setSortAsc(false);
            }}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              sortField === 'date' && !sortAsc
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            Terbaru
          </button>

          {/* Compact vs Detail Toggle */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'compact' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ringkas (4 Pilar)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('detail')}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'detail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Detail (14 Indikator)
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-auto max-h-[500px] border border-slate-200 rounded-md relative">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-20 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="sticky left-0 z-30 bg-slate-50 text-left px-3 py-2.5 whitespace-nowrap border-r border-slate-200 min-w-[240px]">
                <button
                  type="button"
                  onClick={() => handleSort('store')}
                  className="font-semibold text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  ID & Nama Store Baku{renderSortIcon('store')}
                </button>
              </th>
              <th className="text-left px-2.5 py-2.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('city')}
                  className="font-medium hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  Kota & Jenis{renderSortIcon('city')}
                </button>
              </th>
              <th className="text-left px-2.5 py-2.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('date')}
                  className="font-medium hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  Tanggal & Siklus{renderSortIcon('date')}
                </button>
              </th>
              <th className="text-right px-2.5 py-2.5 whitespace-nowrap border-l border-slate-200">
                <span className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSort('overall')}
                    className="font-semibold text-slate-800 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                  >
                    Overall{renderSortIcon('overall')}
                  </button>
                  <InfoNode glossaryKey="overall" size="xs" />
                </span>
              </th>

              {viewMode === 'compact'
                ? (Object.keys(PILLAR_META) as PillarKey[]).map((pk) => (
                    <th key={pk} className="text-right px-2.5 py-2.5 whitespace-nowrap border-l border-slate-100">
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSort(pk)}
                          className="font-medium hover:text-slate-900 cursor-pointer whitespace-nowrap"
                        >
                          {PILLAR_META[pk].shortLabel}
                          {renderSortIcon(pk)}
                        </button>
                        <InfoNode glossaryKey={pk} size="xs" />
                      </span>
                    </th>
                  ))
                : INDICATORS.map((ind) => (
                    <th
                      key={ind.key}
                      title={`${ind.label} (${ind.pillarLabel})`}
                      className="text-center px-2 py-2.5 whitespace-nowrap border-l border-slate-100 min-w-[82px]"
                    >
                      <span className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleSort(ind.key)}
                          className="font-medium text-[11px] hover:text-slate-900 cursor-pointer whitespace-nowrap"
                        >
                          {ind.shortLabel}
                          {renderSortIcon(ind.key)}
                        </button>
                        <InfoNode glossaryKey={ind.key} size="xs" />
                      </span>
                    </th>
                  ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={viewMode === 'compact' ? 8 : 18} className="text-center py-10 text-slate-500">
                  Tidak ada store yang sesuai dengan pencarian &ldquo;{searchQuery}&rdquo;.
                </td>
              </tr>
            ) : (
              rows.map((v) => (
                <tr
                  key={v.visitId}
                  onClick={() => onSelectStore(v.idStore, v.visitId)}
                  className="hover:bg-orange-50/40 transition-colors cursor-pointer group"
                >
                  <td className="sticky left-0 z-10 bg-white group-hover:bg-orange-50/90 px-3 py-2 border-r border-slate-200 transition-colors">
                    <div className="font-medium text-slate-900 truncate max-w-[240px] group-hover:text-orange-700">
                      {v.namaStoreBaku}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {v.idStore}
                      {v.isUnmapped ? ' · Pending Mapping' : ''}
                    </div>
                  </td>
                  <td className="px-2.5 py-2 whitespace-nowrap">
                    <div className="text-slate-700">{v.kotaBaku}</div>
                    <div className="text-[10px] text-slate-400">{v.jenisStore}</div>
                  </td>
                  <td className="px-2.5 py-2 whitespace-nowrap tabular-nums">
                    <div className="text-slate-700">{v.tanggalDisplay}</div>
                    <div className="text-[10px] font-mono text-slate-400">{v.siklusKunjungan}</div>
                  </td>
                  <td
                    className={`px-2.5 py-2 text-right font-mono tabular-nums whitespace-nowrap border-l border-slate-200 ${getScore100CellClass(v.overallIndex)}`}
                  >
                    {v.overallIndex !== null ? formatScore(v.overallIndex) : 'N/A'}
                  </td>

                  {viewMode === 'compact'
                    ? (Object.keys(PILLAR_META) as PillarKey[]).map((pk) => {
                        const val = v.pillarScores[pk];
                        return (
                          <td
                            key={pk}
                            className={`px-2.5 py-2 text-right font-mono tabular-nums whitespace-nowrap border-l border-slate-100 ${getScore100CellClass(val)}`}
                          >
                            {val !== null ? formatScore(val) : 'N/A'}
                          </td>
                        );
                      })
                    : INDICATORS.map((ind) => {
                        const val = v.scores[ind.key];
                        return (
                          <td
                            key={ind.key}
                            title={`${ind.label}: ${v.rawIndicators[ind.key] || 'N/A'}`}
                            className={`px-2 py-2 text-center font-mono tabular-nums whitespace-nowrap border-l border-slate-100 ${getScore5CellClass(val)}`}
                          >
                            {val !== null ? val : 'N/A'}
                          </td>
                        );
                      })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Color Scale Legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {viewMode === 'compact'
            ? 'Skala 0–100 (sesuai ambang kategori eksisting)'
            : 'Skala 1–5 per indikator (N/A = kosong / tidak terlihat)'}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-200 inline-block" /> {viewMode === 'compact' ? '≥ 85 Excellent' : '4–5 Tinggi'}</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-50 border border-amber-200 inline-block" /> {viewMode === 'compact' ? '70–84.9 Stabil' : '3 Cukup'}</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-200 inline-block" /> {viewMode === 'compact' ? '< 70 Priority' : '1–2 Rendah'}</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-slate-100 border border-slate-200 inline-block" /> N/A</span>
        </div>
      </div>
    </section>
  );
};
