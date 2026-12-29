import React from 'react';

export const SkeletonLoader: React.FC = () => {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Memuat data live dari Google Sheets">
      {/* KPI strip skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-lg p-4 h-[108px] flex flex-col justify-between">
            <div className="h-3 w-24 bg-slate-200 rounded" />
            <div className="h-7 w-16 bg-slate-200 rounded" />
            <div className="h-3 w-28 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* 2x2 chart grid skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-lg p-5 h-[360px] flex flex-col">
            <div className="h-4 w-56 bg-slate-200 rounded mb-2" />
            <div className="h-3 w-72 bg-slate-100 rounded mb-6" />
            <div className="flex-1 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};
