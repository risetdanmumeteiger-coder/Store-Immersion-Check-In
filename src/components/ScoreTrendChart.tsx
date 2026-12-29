import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { VisitRecord } from '../types/immersion';
import { formatScore } from '../utils/scoring';
import { buildScoreTrendSeries, ScoreTrendPoint } from '../utils/trendStats';
import { InfoNode } from './InfoNode';

interface ScoreTrendChartProps {
  /** Visits BEFORE applying the single selectedDate filter so the full trend curve stays visible */
  visits: VisitRecord[];
  selectedDate: string;
  onSelectDate: (dateIso: string) => void;
  activeStoreName?: string;
}

const PILLAR_LINES = [
  { key: 'readiness', label: 'Readiness', color: '#4F46E5' },
  { key: 'cleanliness', label: 'Kebersihan', color: '#0284C7' },
  { key: 'display', label: 'Display & VM', color: '#EA580C' },
  { key: 'service', label: 'Stok & Staf', color: '#16A34A' },
] as const;

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({
  visits,
  selectedDate,
  onSelectDate,
  activeStoreName,
}) => {
  const [showPillars, setShowPillars] = useState(false);

  const series = useMemo(() => buildScoreTrendSeries(visits), [visits]);

  const activePoint = useMemo(
    () => (selectedDate ? series.find((p) => p.dateIso === selectedDate) ?? null : null),
    [series, selectedDate],
  );

  const subtitle = activeStoreName
    ? `Perkembangan skor ${activeStoreName} pada ${series.length} tanggal kunjungan (klik titik tanggal untuk fokus)`
    : `Tren rata-rata penilaian pada ${series.length} tanggal kunjungan (klik titik tanggal untuk memfilter tanggal tersebut)`;

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Tren Penilaian Store per Tanggal Kunjungan
            </h3>
            <InfoNode glossaryKey="trendChart" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activePoint && (
            <button
              type="button"
              onClick={() => onSelectDate('')}
              className="px-2.5 py-1 text-[11px] font-medium text-orange-800 bg-orange-50 border border-orange-200 hover:bg-orange-100 rounded-md cursor-pointer tabular-nums"
            >
              Tanggal: {activePoint.dateLabel} ({formatScore(activePoint.overall)}) ×
            </button>
          )}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setShowPillars(false)}
              className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                !showPillars ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Overall
            </button>
            <button
              type="button"
              onClick={() => setShowPillars(true)}
              className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showPillars ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + 4 Pilar
            </button>
          </div>
        </div>
      </div>

      {/* Inline legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 mb-2">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
          <span className="w-3 h-0.5 bg-slate-900 inline-block" aria-hidden="true" />
          Overall Score
        </span>
        {showPillars &&
          PILLAR_LINES.map((pl) => (
            <span key={pl.key} className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: pl.color }} aria-hidden="true" />
              {pl.label}
            </span>
          ))}
        <span className="inline-flex items-center gap-1.5 text-slate-500 ml-auto">
          <span className="w-3 border-t border-dashed border-emerald-700 inline-block" aria-hidden="true" /> Target 85
          <span className="w-3 border-t border-dashed border-amber-600 inline-block ml-1.5" aria-hidden="true" /> Stabil 70
        </span>
      </div>

      {series.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center text-xs text-slate-400">
          Belum ada data tanggal kunjungan untuk membentuk grafik tren.
        </div>
      ) : (
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={series}
              margin={{ top: 14, right: 20, left: -12, bottom: 8 }}
              onClick={(state) => {
                const idx = state?.activeTooltipIndex;
                if (typeof idx === 'number' && series[idx]) {
                  const clickedIso = series[idx].dateIso;
                  onSelectDate(clickedIso === selectedDate ? '' : clickedIso);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 10.5, fill: '#475569' }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                interval="preserveStartEnd"
                minTickGap={18}
              />
              <YAxis
                domain={[40, 100]}
                ticks={[40, 55, 70, 85, 100]}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
              />
              <ReferenceLine y={85} stroke="#15803D" strokeDasharray="3 3" strokeWidth={1.1} />
              <ReferenceLine y={70} stroke="#D97706" strokeDasharray="3 3" strokeWidth={1.1} />
              {activePoint && (
                <ReferenceLine
                  x={activePoint.shortDate}
                  stroke="#EA580C"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                />
              )}
              <Tooltip
                cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as ScoreTrendPoint;
                  const shownStores = pt.storeNames.slice(0, 3);
                  const extra = pt.storeNames.length - shownStores.length;
                  return (
                    <div className="bg-white border border-slate-200 rounded-md shadow-lg p-3 text-xs min-w-[230px]">
                      <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-100">
                        <span className="font-semibold text-slate-900">{pt.dateLabel}</span>
                        <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                          {pt.visitCount} kunjungan{pt.cycles.length === 1 ? ` · ${pt.cycles[0]}` : ''}
                        </span>
                      </div>
                      <div className="space-y-1 tabular-nums">
                        <div className="flex items-center justify-between gap-4 font-semibold text-slate-900">
                          <span>Overall Score</span>
                          <span className="font-mono">{formatScore(pt.overall)}</span>
                        </div>
                        {PILLAR_LINES.map((pl) => (
                          <div key={pl.key} className="flex items-center justify-between gap-4 text-[11px] text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pl.color }} />
                              {pl.label}
                            </span>
                            <span className="font-mono font-medium text-slate-800">
                              {formatScore(pt[pl.key])}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 pt-1.5 border-t border-slate-100 text-[10px] text-slate-500 truncate max-w-[240px]">
                        {shownStores.join(', ')}
                        {extra > 0 ? ` +${extra} store lain` : ''}
                      </p>
                    </div>
                  );
                }}
              />
              {showPillars &&
                PILLAR_LINES.map((pl) => (
                  <Line
                    key={pl.key}
                    type="monotone"
                    dataKey={pl.key}
                    stroke={pl.color}
                    strokeWidth={1.6}
                    dot={{ r: 2.5, fill: pl.color, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              <Line
                type="monotone"
                dataKey="overall"
                stroke="#0F172A"
                strokeWidth={2.5}
                connectNulls
                isAnimationActive={false}
                cursor="pointer"
                dot={(props) => {
                  const { cx, cy, payload } = props as {
                    cx?: number;
                    cy?: number;
                    payload?: ScoreTrendPoint;
                  };
                  if (cx == null || cy == null || !payload) return <g key={`empty-${props.index}`} />;
                  const isSelected = payload.dateIso === selectedDate;
                  return (
                    <circle
                      key={payload.dateIso}
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6.5 : series.length <= 12 ? 4.5 : 3.2}
                      fill={isSelected ? '#EA580C' : '#0F172A'}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 2 : 1.2}
                      style={{ cursor: 'pointer' }}
                    />
                  );
                }}
                activeDot={{ r: 6, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};
