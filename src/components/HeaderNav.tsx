import React from 'react';
import { FileDown, FolderOpen, RefreshCw } from 'lucide-react';
import { TabId } from '../types/immersion';
import { MASTER_DRIVE_FOLDER_URL } from '../utils/scoring';

interface HeaderNavProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  totalVisits: number;
  lastFetchedAt: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onDownloadReport?: () => void;
  isGeneratingReport?: boolean;
  canDownloadReport?: boolean;
  onJumpSection?: (sectionId: string) => void;
}

const PAGES: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Ringkasan & Perbandingan' },
  { id: 'store-insights', label: 'Profil Store & Temuan' },
  { id: 'qa', label: 'Audit QA & Data' },
];

const QUICK_SECTIONS_BY_TAB: Partial<Record<TabId, { id: string; label: string }[]>> = {
  overview: [
    { id: 'ringkasan-eksekutif', label: 'Ringkasan' },
    { id: 'perbandingan-k1-k2', label: 'Perbandingan' },
  ],
  'store-insights': [
    { id: 'profil-store', label: 'Profil & Foto' },
    { id: 'analisis-temuan', label: 'Temuan & Wordcloud' },
  ],
};

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  onChangeTab,
  totalVisits,
  lastFetchedAt,
  isRefreshing,
  onRefresh,
  onDownloadReport,
  isGeneratingReport = false,
  canDownloadReport = false,
  onJumpSection,
}) => {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        {/* Top Row: Brand, live sync info, and primary action */}
        <div className="flex items-center justify-between gap-2 sm:gap-4 py-3 sm:py-3.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-slate-900 flex items-center justify-center shrink-0" aria-hidden="true">
              <span className="text-orange-500 font-bold text-xs sm:text-sm tracking-tighter">E</span>
            </div>
            <h1 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
              <span className="sm:hidden">EIGER Immersion Hub</span>
              <span className="hidden sm:inline">EIGER Store Immersion Analytics Hub</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 tabular-nums whitespace-nowrap">
              <span className="font-medium text-slate-700">{totalVisits} kunjungan</span>
              <span aria-hidden="true">·</span>
              <span>{lastFetchedAt ? `Sinkron: ${lastFetchedAt}` : 'Menghubungkan...'}</span>
            </div>

            <a
              href={MASTER_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              Folder Drive
            </a>

            {onDownloadReport && (
              <button
                type="button"
                onClick={onDownloadReport}
                disabled={!canDownloadReport || isGeneratingReport}
                aria-label="Download Report PDF"
                title="Unduh ringkasan eksekutif 3 halaman (PDF)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                <span className="sm:hidden">{isGeneratingReport ? 'PDF...' : 'PDF'}</span>
                <span className="hidden sm:inline">
                  {isGeneratingReport ? 'Membuat PDF...' : 'Download Report'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh Live Data"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="sm:hidden">{isRefreshing ? 'Muat...' : 'Refresh'}</span>
              <span className="hidden sm:inline">{isRefreshing ? 'Memuat...' : 'Refresh Live Data'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Row: 3 Pages + Context-Aware Quick-Jump Links */}
        <div className="flex items-center justify-between gap-4 overflow-x-auto -mb-px scrollbar-none">
          <nav aria-label="Navigasi halaman utama" className="flex items-center gap-1 sm:gap-2 shrink-0">
            {PAGES.map((page) => {
              const isActive = activeTab === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeTab(page.id)}
                  className={`relative px-3 py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-orange-600 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {page.label}
                </button>
              );
            })}
          </nav>

          {QUICK_SECTIONS_BY_TAB[activeTab] && onJumpSection && (
            <nav
              aria-label="Lompat ke bagian"
              className="hidden md:flex items-center gap-4 text-xs text-slate-500 shrink-0 py-2"
            >
              {QUICK_SECTIONS_BY_TAB[activeTab]!.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onJumpSection(sec.id)}
                  className="hover:text-orange-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {sec.label}
                </button>
              ))}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};
