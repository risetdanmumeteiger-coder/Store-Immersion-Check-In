import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IndicatorDistributionRow } from '../utils/scoringStats';
import { InfoNode } from './InfoNode';

interface ScaleDistributionChartProps {
  distributions: IndicatorDistributionRow[];
}

const SCALE_META = [
  { key: 's1Pct', countKey: 's1Count', label: 'Skor 1', desc: 'Kritis', color: '#B91C1C' },
  { key: 's2Pct', countKey: 's2Count', label: 'Skor 2', desc: 'Kurang', color: '#EA580C' },
  { key: 's3Pct', countKey: 's3Count', label: 'Skor 3', desc: 'Cukup', color: '#D97706' },
  { key: 's4Pct', countKey: 's4Count', label: 'Skor 4', desc: 'Baik', color: '#22C55E' },
  { key: 's5Pct', countKey: 's5Count', label: 'Skor 5', desc: 'Excellent', color: '#15803D' },
] as const;

export const ScaleDistributionChart: React.FC<ScaleDistributionChartProps> = ({ distributions }) => {
  const [sortMode, setSortMode] = useState<'avg' | 'risk'>('avg');

  const chartData = useMemo(() => {
    const copy = [...distributions];
    if (sortMode === 'risk') {
      copy.sort((a, b) => {
        if (b.bottomTwoPct !== a.bottomTwoPct) return b.bottomTwoPct - a.bottomTwoPct;
        return (a.score100 ?? 999) - (b.score100 ?? 999);
      });
    } else {
      copy.sort((a, b) => (a.score100 ?? 999) - (b.score100 ?? 999));
    }
    return copy;
  }, [distributions, sortMode]);

  const pctLabel = (val: unknown) => {
    if (typeof val !== 'number' || val < 8) return '';
    return `${Math.round(val)}%`;
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            Distribusi Skala 1–5 per Indikator (100% Stacked)
            <InfoNode glossaryKey="scaleDistribution" />
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            Proporsi toko bernilai 1–5 di tiap indikator (N/A dikecualikan)
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setSortMode('avg')}
            className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
              sortMode === 'avg' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Skor Terendah
          </button>
          <button
            type="button"
            onClick={() => setSortMode('risk')}
            className={`px-2 py-1 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
              sortMode === 'risk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Risiko 1–2
          </button>
        </div>
      </div>

      {/* Inline legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 mb-3">
        {SCALE_META.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: s.color }} aria-hidden="true" />
            <span className="font-medium text-slate-800">{s.label}</span>
            <span className="text-slate-400">({s.desc})</span>
          </span>
        ))}
      </div>

      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 20, right: 16, left: 6, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              allowDataOverflow
              tickFormatter={(v) => `${v}%`}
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
            <Tooltip
              cursor={{ fill: '#F8FAFC' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as IndicatorDistributionRow;
                return (
                  <div className="bg-white border border-slate-200 rounded-md shadow-lg p-3 text-xs min-w-[230px]">
                    <p className="font-semibold text-slate-900">{d.label}</p>
                    <p className="text-[11px] text-slate-500 mb-2 tabular-nums">
                      {d.pillarLabel} · Valid n={d.validCount}{d.naCount > 0 ? ` · N/A=${d.naCount}` : ''}
                    </p>
                    <div className="space-y-1 tabular-nums">
                      {[...SCALE_META].reverse().map((s) => {
                        const pct = d[s.key];
                        const cnt = d[s.countKey];
                        return (
                          <div key={s.key} className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-slate-700">
                              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: s.color }} />
                              {s.label} ({s.desc})
                            </span>
                            <span className="font-mono font-medium text-slate-900">
                              {cnt} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }}
            />
            {SCALE_META.map((s) => (
              <Bar key={s.key} dataKey={s.key} stackId="scale" fill={s.color} barSize={19} isAnimationActive={false}>
                <LabelList
                  dataKey={s.key}
                  position="center"
                  formatter={pctLabel}
                  style={{ fontSize: 10, fontWeight: 600, fill: '#FFFFFF', fontFamily: 'IBM Plex Mono, monospace' }}
                />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
