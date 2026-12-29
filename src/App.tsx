import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { FieldPhoto, FilterState, LiveDataset, ScoreBand, StoreType, TabId } from './types/immersion';
import { fetchLiveDataset } from './services/sheetsService';
import { applyFilters, exportVisitsToCSV } from './utils/scoring';
import { buildVisitDateOptions } from './utils/trendStats';
import { downloadExecutivePdfReport } from './utils/pdfReport';
import { HeaderNav } from './components/HeaderNav';
import { FilterBar } from './components/FilterBar';
import { SkeletonLoader } from './components/SkeletonLoader';
import { OverviewTab } from './components/OverviewTab';
import { DeltaTab } from './components/DeltaTab';
import { StoreDeepDiveTab } from './components/StoreDeepDiveTab';
import { InsightsTab } from './components/InsightsTab';
import { QaAuditTab } from './components/QaAuditTab';
import { LightboxModal } from './components/LightboxModal';

const INITIAL_FILTERS: FilterState = {
  cities: [],
  storeTypes: [],
  storeId: '',
  cycleMode: 'all',
  traffic: [],
  timeOfDay: [],
  dateStart: '',
  dateEnd: '',
};

export default function App() {
  const [dataset, setDataset] = useState<LiveDataset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [scoreBandFilter, setScoreBandFilter] = useState<ScoreBand | ''>('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Store Deep-Dive selection & Wordcloud synced store
  const [deepDiveStoreId, setDeepDiveStoreId] = useState('');
  const [deepDiveVisitId, setDeepDiveVisitId] = useState('');
  const [wordCloudStoreId, setWordCloudStoreId] = useState('');

  // Lightbox state
  const [lightboxState, setLightboxState] = useState<{
    photos: FieldPhoto[];
    index: number;
    storeName: string;
  } | null>(null);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchLiveDataset();
      setDataset(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil data terbaru dari Google Sheets.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Dynamic visit date dropdown options scoped to the selected global store
  const dateOptions = useMemo(() => {
    if (!dataset) return [];
    return buildVisitDateOptions(dataset.visits, filters.storeId);
  }, [dataset, filters.storeId]);

  // Auto-clear selectedDate when switching store if that date does not exist for the new store
  useEffect(() => {
    if (!selectedDate) return;
    const stillValid = dateOptions.some((o) => o.dateIso === selectedDate);
    if (!stillValid) setSelectedDate('');
  }, [dateOptions, selectedDate]);

  // Keep Wordcloud store synced when global store filter changes
  useEffect(() => {
    setWordCloudStoreId(filters.storeId);
  }, [filters.storeId]);

  // Visits matching global filters + scoreBand (used for ScoreTrendChart so the full curve stays visible)
  const visitsBeforeDate = useMemo(() => {
    if (!dataset) return [];
    const base = applyFilters(dataset.visits, filters);
    return scoreBandFilter ? base.filter((v) => v.scoreBand === scoreBandFilter) : base;
  }, [dataset, filters, scoreBandFilter]);

  const filteredVisits = useMemo(() => {
    if (!selectedDate) return visitsBeforeDate;
    return visitsBeforeDate.filter((v) => v.tanggalIso === selectedDate);
  }, [visitsBeforeDate, selectedDate]);

  const activeStoreIds = useMemo(
    () => new Set(filteredVisits.map((v) => v.idStore)),
    [filteredVisits],
  );

  const activeGlobalStoreName = useMemo(() => {
    if (!dataset || !filters.storeId) return undefined;
    return dataset.stores.find((s) => s.idStore === filters.storeId)?.namaStoreBaku;
  }, [dataset, filters.storeId]);

  const handleToggleCity = useCallback((city: string) => {
    setFilters((prev) => {
      const next = prev.cities.includes(city)
        ? prev.cities.filter((c) => c !== city)
        : [...prev.cities, city];
      return { ...prev, cities: next };
    });
  }, []);

  const handleToggleStoreType = useCallback((storeType: StoreType) => {
    setFilters((prev) => {
      const next = prev.storeTypes.includes(storeType)
        ? prev.storeTypes.filter((t) => t !== storeType)
        : [...prev.storeTypes, storeType];
      return { ...prev, storeTypes: next };
    });
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setScoreBandFilter('');
    setSelectedDate('');
    setWordCloudStoreId('');
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleJumpSection = useCallback(
    (sectionId: string) => {
      const targetTab: TabId =
        sectionId === 'profil-store' || sectionId === 'analisis-temuan'
          ? 'store-insights'
          : 'overview';
      if (activeTab !== targetTab) {
        setActiveTab(targetTab);
        window.setTimeout(() => scrollToSection(sectionId), 60);
      } else {
        scrollToSection(sectionId);
      }
    },
    [activeTab, scrollToSection],
  );

  const handleSelectStore = useCallback(
    (storeId: string, visitId?: string) => {
      setDeepDiveStoreId(storeId);
      setDeepDiveVisitId(visitId || '');
      setWordCloudStoreId(storeId);
      if (activeTab !== 'store-insights') {
        setActiveTab('store-insights');
        window.setTimeout(() => scrollToSection('profil-store'), 80);
      } else {
        scrollToSection('profil-store');
      }
    },
    [activeTab, scrollToSection],
  );

  const handleExportCSV = useCallback(() => {
    if (filteredVisits.length === 0) return;
    const csv = exportVisitsToCSV(filteredVisits);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.download = `eiger-store-immersion-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredVisits]);

  const handleDownloadReport = useCallback(() => {
    if (!dataset || filteredVisits.length === 0 || isGeneratingReport) return;
    setIsGeneratingReport(true);
    try {
      const parts: string[] = [];
      if (activeGlobalStoreName) parts.push(activeGlobalStoreName);
      if (filters.cities.length > 0) parts.push(`Kota: ${filters.cities.join(', ')}`);
      if (filters.storeTypes.length > 0) parts.push(`Jenis: ${filters.storeTypes.join(', ')}`);
      if (scoreBandFilter) parts.push(`Status: ${scoreBandFilter}`);
      if (selectedDate) {
        const label = dateOptions.find((o) => o.dateIso === selectedDate)?.dateLabel ?? selectedDate;
        parts.push(`Tanggal: ${label}`);
      }
      if (filters.cycleMode !== 'all') parts.push(`Siklus: ${filters.cycleMode.toUpperCase()}`);
      const scopeLabel = parts.length > 0 ? parts.join(' | ') : 'Seluruh Jaringan Store (Nasional)';
      downloadExecutivePdfReport(filteredVisits, dataset.storeDeltas, dataset.totalCuratedPhotos, {
        scopeLabel,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Gagal membuat PDF: ${err.message}` : 'Gagal membuat laporan PDF.',
      );
    } finally {
      window.setTimeout(() => setIsGeneratingReport(false), 300);
    }
  }, [
    dataset,
    filteredVisits,
    isGeneratingReport,
    activeGlobalStoreName,
    filters,
    scoreBandFilter,
    selectedDate,
    dateOptions,
  ]);

  const handleOpenLightbox = useCallback(
    (photos: FieldPhoto[], index: number, storeName: string) => {
      setLightboxState({ photos, index, storeName });
    },
    [],
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        totalVisits={dataset?.visits.length ?? 0}
        lastFetchedAt={dataset?.lastFetchedAt ?? ''}
        isRefreshing={isRefreshing || isLoading}
        onRefresh={() => loadData(true)}
        onDownloadReport={handleDownloadReport}
        isGeneratingReport={isGeneratingReport}
        canDownloadReport={Boolean(dataset && filteredVisits.length > 0)}
        onJumpSection={handleJumpSection}
      />

      {dataset && (
        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={handleResetAllFilters}
          onExportCSV={handleExportCSV}
          cities={dataset.cities}
          stores={dataset.stores}
          dateOptions={dateOptions}
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          filteredCount={filteredVisits.length}
          filteredStoreCount={activeStoreIds.size}
          totalCount={dataset.visits.length}
          scoreBandFilter={scoreBandFilter}
          onClearScoreBand={() => setScoreBandFilter('')}
        />
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs text-red-900"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
              <span className="truncate sm:whitespace-normal">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Coba Lagi
            </button>
          </div>
        )}

        {isLoading && !dataset ? (
          <SkeletonLoader />
        ) : dataset ? (
          activeTab === 'overview' ? (
            <div className="space-y-12">
              {/* Section 1: Ringkasan Eksekutif */}
              <section id="ringkasan-eksekutif" className="scroll-mt-24 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Ringkasan Eksekutif
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Performa nasional Store Immersion Index, 14 indikator operasional, matriks kota, dampak traffic, dan watchlist prioritas
                    </p>
                  </div>
                </div>
                <OverviewTab
                  visits={filteredVisits}
                  trendVisits={visitsBeforeDate}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  activeStoreName={activeGlobalStoreName}
                  storeDeltas={dataset.storeDeltas}
                  totalCuratedPhotos={dataset.totalCuratedPhotos}
                  activeCities={filters.cities}
                  onToggleCity={handleToggleCity}
                  activeStoreTypes={filters.storeTypes}
                  onToggleStoreType={handleToggleStoreType}
                  activeScoreBand={scoreBandFilter}
                  onToggleScoreBand={setScoreBandFilter}
                  onSelectStore={handleSelectStore}
                  onResetFilters={handleResetAllFilters}
                />
              </section>

              {/* Section 2: Perbandingan K1 vs K2 */}
              <section
                id="perbandingan-k1-k2"
                className="scroll-mt-24 pt-10 border-t border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Perbandingan K1 vs K2 & Progresi Siklus
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Evaluasi before-vs-after untuk store dengan kunjungan berulang lengkap dengan perbandingan foto berdampingan
                    </p>
                  </div>
                </div>
                <DeltaTab
                  storeDeltas={dataset.storeDeltas}
                  activeStoreIds={activeStoreIds}
                  onOpenLightbox={handleOpenLightbox}
                  onJumpToStore={(id) => handleSelectStore(id)}
                />
              </section>
            </div>
          ) : activeTab === 'store-insights' ? (
            <div className="space-y-12">
              {/* Section 3: Profil Store & Galeri Foto */}
              <section id="profil-store" className="scroll-mt-24 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Profil Store & Galeri Bukti Lapangan
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Detail scorecard 4 pilar, 14 indikator, catatan kualitatif, dan dokumentasi foto terkurasi per kategori
                    </p>
                  </div>
                </div>
                <StoreDeepDiveTab
                  allVisits={dataset.visits}
                  selectedStoreId={deepDiveStoreId}
                  selectedVisitId={deepDiveVisitId}
                  onChangeStore={(storeId) => {
                    setDeepDiveStoreId(storeId);
                    setWordCloudStoreId(storeId);
                  }}
                  onChangeVisit={setDeepDiveVisitId}
                  onOpenLightbox={handleOpenLightbox}
                />
              </section>

              {/* Section 4: Analisis Temuan & Wordcloud */}
              <section
                id="analisis-temuan"
                className="scroll-mt-24 pt-10 border-t border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Analisis Temuan & Suara Mystery Shopper
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Visualisasi Wordcloud dinamis per store dan pencarian catatan verbatim lapangan
                    </p>
                  </div>
                </div>
                <InsightsTab
                  visits={filteredVisits}
                  allVisits={dataset.visits}
                  selectedStoreId={wordCloudStoreId}
                  onChangeStore={setWordCloudStoreId}
                  onSelectStore={handleSelectStore}
                />
              </section>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    Audit QA & Kualitas Data
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Halaman khusus kontrol kualitas data, kelengkapan dokumentasi foto, dan kalibrasi skor observer anonim
                  </p>
                </div>
              </div>
              <QaAuditTab
                visits={filteredVisits}
                onSelectStore={handleSelectStore}
              />
            </div>
          )
        ) : null}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>EIGER Store Immersion Analytics Hub · Market Research, Spatial, Marketing & Retail Ops</span>
          <span className="tabular-nums">
            Sumber data: Google Sheets Publik (Live CSV) · Tanpa login
          </span>
        </div>
      </footer>

      {lightboxState && (
        <LightboxModal
          photos={lightboxState.photos}
          currentIndex={lightboxState.index}
          storeName={lightboxState.storeName}
          onClose={() => setLightboxState(null)}
          onChangeIndex={(index) =>
            setLightboxState((prev) => (prev ? { ...prev, index } : null))
          }
        />
      )}
    </div>
  );
}
