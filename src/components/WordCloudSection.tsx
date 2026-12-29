import React, { useMemo, useState } from 'react';
import { extractWordCloudTerms, layoutWordCloud, PlacedWord } from '../utils/wordcloud';
import { ISSUE_KEYWORD_THEMES } from '../utils/scoring';
import { InfoNode } from './InfoNode';

interface WordCloudStoreOption {
  idStore: string;
  name: string;
  city: string;
  count: number;
}

interface WordCloudSectionProps {
  notes: string[];
  activeWord: string;
  onSelectWord: (word: string) => void;
  storeOptions: WordCloudStoreOption[];
  selectedStoreId: string;
  activeStoreName: string;
  onChangeStore: (storeId: string) => void;
}

const VIEW_WIDTH = 860;
const VIEW_HEIGHT = 330;

export const WordCloudSection: React.FC<WordCloudSectionProps> = ({
  notes,
  activeWord,
  onSelectWord,
  storeOptions,
  selectedStoreId,
  activeStoreName,
  onChangeStore,
}) => {
  const [maxWords, setMaxWords] = useState<30 | 50 | 75>(50);
  const [onlyThemeWords, setOnlyThemeWords] = useState(false);
  const [hovered, setHovered] = useState<PlacedWord | null>(null);

  const terms = useMemo(
    () => extractWordCloudTerms(notes, { maxWords, onlyThemeWords }),
    [notes, maxWords, onlyThemeWords],
  );

  const placedWords = useMemo(
    () => layoutWordCloud(terms, VIEW_WIDTH, VIEW_HEIGHT),
    [terms],
  );

  const topWords = useMemo(() => terms.slice(0, 6), [terms]);

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            Wordcloud Suara Mystery Shopper
            <InfoNode glossaryKey="wordcloud" />
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {activeStoreName ? (
              <>
                Menampilkan kata kunci khusus{' '}
                <span className="font-semibold text-orange-700">{activeStoreName}</span> ({notes.length} catatan lapangan)
              </>
            ) : (
              <>
                Kata paling sering muncul pada {notes.length} catatan lapangan (klik kata untuk memfilter & menyorot feed temuan)
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Dynamic Store Selector for Wordcloud */}
          <label className="sr-only" htmlFor="wordcloud-store-select">Pilih Store untuk Wordcloud</label>
          <select
            id="wordcloud-store-select"
            value={selectedStoreId}
            onChange={(e) => onChangeStore(e.target.value)}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border focus:outline-none focus:border-orange-500 cursor-pointer max-w-[260px] ${
              selectedStoreId
                ? 'bg-orange-50 text-orange-900 border-orange-300'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <option value="">Cakupan: Semua Store (sesuai filter)</option>
            {storeOptions.map((s) => (
              <option key={s.idStore} value={s.idStore}>
                {s.name} ({s.count}x)
              </option>
            ))}
          </select>

          {/* Scope toggle */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setOnlyThemeWords(false)}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                !onlyThemeWords ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kata
            </button>
            <button
              type="button"
              onClick={() => setOnlyThemeWords(true)}
              className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                onlyThemeWords ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kata Kunci Isu
            </button>
          </div>

          {/* Max words control */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px] tabular-nums">
            {([30, 50, 75] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setMaxWords(n)}
                className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer ${
                  maxWords === n ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Wordcloud Canvas */}
      <div className="relative bg-slate-50/70 border border-slate-200 rounded-lg overflow-hidden">
        {placedWords.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center gap-2 text-xs text-slate-500 px-4 text-center">
            <p>Tidak ada cukup teks catatan lapangan pada store/filter saat ini untuk membentuk Wordcloud.</p>
            {onlyThemeWords && (
              <button
                type="button"
                onClick={() => setOnlyThemeWords(false)}
                className="text-orange-700 font-medium hover:underline cursor-pointer"
              >
                Tampilkan Semua Kata
              </button>
            )}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            role="img"
            aria-label={`Visualisasi Wordcloud feedback Mystery Shopper ${activeStoreName || 'semua store'}`}
            className="w-full h-auto min-h-[220px] max-h-[360px] block select-none"
          >
            {placedWords.map((word) => {
              const isSelected = activeWord.toLowerCase() === word.text.toLowerCase();
              const isHovered = hovered?.text === word.text;
              const isDimmed =
                (activeWord && !isSelected) || (hovered && !isHovered && !isSelected);
              const centerX = word.x + word.width / 2;
              const centerY = word.y + word.height / 2;

              return (
                <g
                  key={word.text}
                  transform={`translate(${centerX}, ${centerY}) rotate(${word.rotate})`}
                  onClick={() => onSelectWord(isSelected ? '' : word.text)}
                  onMouseEnter={() => setHovered(word)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer"
                  style={{
                    opacity: isDimmed ? 0.28 : 1,
                    transition: 'opacity 160ms ease',
                  }}
                >
                  {isSelected && (
                    <rect
                      x={-word.width / 2 + 2}
                      y={-word.fontSize * 0.62}
                      width={Math.max(24, (word.rotate === 0 ? word.width : word.height) - 4)}
                      height={word.fontSize * 1.1}
                      rx={4}
                      fill="#FFEDD5"
                      stroke="#EA580C"
                      strokeWidth={1.5}
                    />
                  )}
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={word.fontSize}
                    fontWeight={word.weight > 0.45 || isSelected ? 700 : word.weight > 0.2 ? 600 : 500}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fill={isSelected ? '#C2410C' : word.color}
                  >
                    {word.text}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Dynamic hover readout */}
        {hovered && (
          <div className="pointer-events-none absolute top-3 right-3 bg-white border border-slate-200 rounded-md shadow-md px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: hovered.color }}
                aria-hidden="true"
              />
              <span>{hovered.text}</span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
              {hovered.count} catatan ({hovered.pct}%) · {hovered.themeLabel}
            </p>
          </div>
        )}
      </div>

      {/* Footer: Top words readout + theme color legend */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-slate-700">Teratas:</span>
          {topWords.map((w, i) => (
            <button
              key={w.text}
              type="button"
              onClick={() => onSelectWord(activeWord.toLowerCase() === w.text.toLowerCase() ? '' : w.text)}
              className={`hover:underline cursor-pointer tabular-nums ${
                activeWord.toLowerCase() === w.text.toLowerCase() ? 'text-orange-700 font-semibold' : 'text-slate-600'
              }`}
            >
              {w.text} ({w.count}){i < topWords.length - 1 ? ' ·' : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
          {ISSUE_KEYWORD_THEMES.slice(0, 4).map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: t.color }}
                aria-hidden="true"
              />
              {t.label.split(' ')[0]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-700 inline-block" aria-hidden="true" />
            Umum
          </span>
        </div>
      </div>
    </section>
  );
};
