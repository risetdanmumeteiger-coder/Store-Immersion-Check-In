import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  FilterState,
  ScoreBand,
  StoreType,
  TimeOfDay,
  TrafficLevel,
} from '../types/immersion';
import { countActiveFilters, formatScore } from '../utils/scoring';
import { VisitDateOption } from '../utils/trendStats';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onExportCSV: () => void;
  cities: string[];
  stores: { idStore: string; namaStoreBaku: string; kotaBaku: string; jenisStore: StoreType; visitCount: number }[];
  dateOptions: VisitDateOption[];
  selectedDate: string;
  onChangeDate: (dateIso: string) => void;
  filteredCount: number;
  filteredStoreCount: number;
  totalCount: number;
  scoreBandFilter: ScoreBand | '';
  onClearScoreBand: () => void;
}

const STORE_TYPES: StoreType[] = ['Flagship', 'Store', 'Belum Dipetakan'];
const TRAFFIC_OPTIONS: TrafficLevel[] = ['Sepi', 'Normal', 'Ramai'];
const TIME_OPTIONS: TimeOfDay[] = ['Pagi', 'Siang', 'Sore', 'Malam'];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  onReset,
  onExportCSV,
  cities,
  stores,
  dateOptions,
  selectedDate,
  onChangeDate,
  filteredCount,
  filteredStoreCount,
  totalCount,
  scoreBandFilter,
  onClearScoreBand,
}) => {
  const [cityOpen, setCityOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [storeQuery, setStoreQuery] = useState('');
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const cityRef = useRef<HTMLDivElement>(null);
  const storeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) setCityOpen(false);
      if (storeRef.current && !storeRef.current.contains(e.target as Node)) setStoreOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeCount = countActiveFilters(filters) + (scoreBandFilter ? 1 : 0) + (selectedDate ? 1 : 0);

  const toggleCity = (city: string) => {
    const next = filters.cities.includes(city)
      ? filters.cities.filter((c) => c !== city)
      : [...filters.cities, city];
    onChange({ ...filters, cities: next });
  };

  const toggleStoreType = (t: StoreType) => {
    const next = filters.storeTypes.includes(t)
      ? filters.storeTypes.filter((x) => x !== t)
      : [...filters.storeTypes, t];
    onChange({ ...filters, storeTypes: next });
  };

  const toggleTraffic = (t: TrafficLevel) => {
    const next = filters.traffic.includes(t)
      ? filters.traffic.filter((x) => x !== t)
      : [...filters.traffic, t];
    onChange({ ...filters, traffic: next });
  };

  const toggleTime = (t: TimeOfDay) => {
    const next = filters.timeOfDay.includes(t)
      ? filters.timeOfDay.filter((x) => x !== t)
      : [...filters.timeOfDay, t];
    onChange({ ...filters, timeOfDay: next });
  };

  const selectedStoreLabel =
    stores.find((s) => s.idStore === filters.storeId)?.namaStoreBaku || 'Semua Store';

  const matchingStores = stores.filter((s) => {
    const q = storeQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.namaStoreBaku.toLowerCase().includes(q) ||
      s.kotaBaku.toLowerCase().includes(q) ||
      s.idStore.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-slate-50/95 md:sticky md:top-0 z-30 border-b border-slate-200 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5">
        {/* Mobile compact bar */}
        <div className="flex items-center justify-between gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Filter Global {activeCount > 0 ? `(${activeCount})` : ''}
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredCount}/{totalCount} · {filteredStoreCount} st
            </span>
            <button
              type="button"
              onClick={onExportCSV}
              aria-label="Export CSV"
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>
        </div>

        {/* Filter Controls Grid */}
        <div className={`${mobileExpanded ? 'flex' : 'hidden'} md:flex flex-col gap-2 mt-2.5 md:mt-0`}>
          {/* Row 1: Primary dropdown filters + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-select Kota */}
            <div ref={cityRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setCityOpen((v) => !v);
                  setStoreOpen(false);
                }}
                aria-expanded={cityOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  filters.cities.length > 0
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                Kota
                {filters.cities.length > 0 ? ` (${filters.cities.length})` : ': Semua'}
                <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
              </button>
              {cityOpen && (
                <div className="absolute left-0 mt-1 w-56 bg-white border border-slate-200 rounded-md shadow-lg z-40 p-1.5 max-h-64 overflow-y-auto">
                  {cities.length === 0 ? (
                    <p className="text-xs text-slate-400 px-2 py-2">Belum ada data kota</p>
                  ) : (
                    cities.map((city) => {
                      const checked = filters.cities.includes(city);
                      return (
                        <label
                          key={city}
                          className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 cursor-pointer text-xs text-slate-700"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCity(city)}
                            className="accent-orange-600 rounded"
                          />
                          <span className="truncate">{city}</span>
                        </label>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Searchable Store dropdown */}
            <div ref={storeRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setStoreOpen((v) => !v);
                  setCityOpen(false);
                }}
                aria-expanded={storeOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap max-w-[230px] cursor-pointer ${
                  filters.storeId
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="truncate">{filters.storeId ? selectedStoreLabel : 'Store: Semua'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
              </button>
              {storeOpen && (
                <div className="absolute left-0 mt-1 w-80 bg-white border border-slate-200 rounded-md shadow-lg z-40 p-2">
                  <div className="relative mb-1.5">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      value={storeQuery}
                      onChange={(e) => setStoreQuery(e.target.value)}
                      placeholder="Cari nama store, kota, atau ID..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:border-orange-500"
                    />
                    {storeQuery && (
                      <button
                        type="button"
                        onClick={() => setStoreQuery('')}
                        aria-label="Hapus pencarian store"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        onChange({ ...filters, storeId: '' });
                        setStoreOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 text-xs rounded hover:bg-slate-50 cursor-pointer ${
                        !filters.storeId ? 'font-semibold text-orange-700 bg-orange-50' : 'text-slate-700'
                      }`}
                    >
                      Semua Store ({stores.length})
                    </button>
                    {matchingStores.map((s) => (
                      <button
                        key={s.idStore}
                        type="button"
                        onClick={() => {
                          onChange({ ...filters, storeId: s.idStore });
                          setStoreOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 text-xs rounded hover:bg-slate-50 cursor-pointer ${
                          filters.storeId === s.idStore ? 'font-semibold text-orange-700 bg-orange-50' : 'text-slate-700'
                        }`}
                      >
                        <div className="truncate">{s.namaStoreBaku}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {s.idStore} · {s.kotaBaku} · {s.visitCount}x
                        </div>
                      </button>
                    ))}
                    {matchingStores.length === 0 && (
                      <p className="text-xs text-slate-400 px-2.5 py-3 text-center">Store tidak ditemukan</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Siklus / Kunjungan */}
            <label className="sr-only" htmlFor="filter-cycle">Siklus Kunjungan</label>
            <select
              id="filter-cycle"
              value={filters.cycleMode}
              onChange={(e) => onChange({ ...filters, cycleMode: e.target.value as FilterState['cycleMode'] })}
              className="px-2.5 py-1.5 text-xs font-medium bg-white text-slate-700 border border-slate-200 hover:border-slate-300 rounded-md focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Siklus: Semua</option>
              <option value="k1">Kunjungan 1 (K1)</option>
              <option value="k2">Kunjungan 2+ (K2/S2)</option>
              <option value="latest">Hanya Terbaru per Store</option>
            </select>

            {/* Store-scoped Visit Date dropdown */}
            <label className="sr-only" htmlFor="filter-visit-date">Tanggal Kunjungan</label>
            <select
              id="filter-visit-date"
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border focus:outline-none focus:border-orange-500 cursor-pointer tabular-nums max-w-[260px] ${
                selectedDate
                  ? 'bg-orange-50 text-orange-900 border-orange-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <option value="">
                {filters.storeId
                  ? `Tanggal: Semua (${dateOptions.length} tgl store)`
                  : `Tanggal: Semua (${dateOptions.length} tgl)`}
              </option>
              {dateOptions.map((opt) => (
                <option key={opt.dateIso} value={opt.dateIso}>
                  {filters.storeId
                    ? `${opt.dateLabel}${opt.cycles.length ? ` · ${opt.cycles.join('/')}` : ''} · Skor ${formatScore(opt.avgScore)}`
                    : `${opt.dateLabel} (${opt.visitCount} visit)`}
                </option>
              ))}
            </select>

            <div className="flex-1" />

            {/* Desktop counter + actions */}
            <div className="hidden md:flex items-center gap-2">
              <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                Menampilkan <span className="font-semibold text-slate-900">{filteredCount}</span> kunjungan · <span className="font-semibold text-slate-900">{filteredStoreCount}</span> store
              </span>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset Filter ({activeCount})
                </button>
              )}
              <button
                type="button"
                onClick={onExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export Filtered CSV
              </button>
            </div>
          </div>

          {/* Row 2: Compact segmented toggles for Jenis Store, Traffic, Jam */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 mr-1">Jenis:</span>
              {STORE_TYPES.map((st) => {
                const active = filters.storeTypes.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleStoreType(st)}
                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 mr-1">Traffic:</span>
              {TRAFFIC_OPTIONS.map((tr) => {
                const active = filters.traffic.includes(tr);
                return (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => toggleTraffic(tr)}
                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {tr}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 mr-1">Jam:</span>
              {TIME_OPTIONS.map((tm) => {
                const active = filters.timeOfDay.includes(tm);
                return (
                  <button
                    key={tm}
                    type="button"
                    onClick={() => toggleTime(tm)}
                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {tm}
                  </button>
                );
              })}
            </div>

            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="md:hidden inline-flex items-center gap-1 px-2 py-0.5 text-orange-700 font-medium underline cursor-pointer"
              >
                Reset Filter ({activeCount})
              </button>
            )}
          </div>

          {/* Active Cross-Filter Chips */}
          {(filters.cities.length > 0 || filters.storeTypes.length > 0 || scoreBandFilter || selectedDate) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-200/70 text-[11px]">
              <span className="text-slate-400 mr-0.5">Filter aktif:</span>
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => onChangeDate('')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-600 text-white hover:bg-orange-700 font-medium cursor-pointer tabular-nums"
                >
                  Tanggal: {dateOptions.find((d) => d.dateIso === selectedDate)?.dateLabel ?? selectedDate}
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
              {scoreBandFilter && (
                <button
                  type="button"
                  onClick={onClearScoreBand}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100 font-medium cursor-pointer"
                >
                  Status: {scoreBandFilter === 'Good / Stabil' ? 'Stabil' : scoreBandFilter === 'Priority Action' ? 'Priority' : 'Excellent'}
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
              {filters.cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleCity(city)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white hover:bg-slate-800 font-medium cursor-pointer"
                >
                  Kota: {city}
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}
              {filters.storeTypes.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStoreType(st)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-white hover:bg-slate-700 font-medium cursor-pointer"
                >
                  Jenis: {st}
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
