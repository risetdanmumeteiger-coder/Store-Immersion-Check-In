import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { VisitRecord } from '../types/immersion';
import { average, formatScore, round1 } from '../utils/scoring';

interface QaAuditTabProps {
  visits: VisitRecord[];
  onSelectStore: (storeId: string, visitId?: string) => void;
}

export const QaAuditTab: React.FC<QaAuditTabProps> = ({ visits, onSelectStore }) => {
  // Observer Activity & Score Calibration Summary
  const observerSummary = useMemo(() => {
    const groups = new Map<string, VisitRecord[]>();
    for (const v of visits) {
      const list = groups.get(v.observerCode) ?? [];
      list.push(v);
      groups.set(v.observerCode, list);
    }

    const globalAvg = average(visits.map((v) => v.overallIndex));

    return Array.from(groups.entries())
      .map(([name, list]) => {
        const avgScore = round1(average(list.map((v) => v.overallIndex)));
        const avgPhoto = round1(average(list.map((v) => v.kelengkapanFotoPct)));
        const totalPhotos = list.reduce((s, v) => s + v.photos.length, 0);
        const bias =
          avgScore !== null && globalAvg !== null ? round1(avgScore - globalAvg) : null;
        return {
          name,
          visitCount: list.length,
          uniqueStores: new Set(list.map((v) => v.idStore)).size,
          avgScore,
          bias,
          avgPhoto,
          totalPhotos,
        };
      })
      .sort((a, b) => b.visitCount - a.visitCount);
  }, [visits]);

  // Automatic Data Health Flags
  const healthFlags = useMemo(() => {
    const unmapped = visits.filter((v) => v.isUnmapped);
    const zeroCurated = visits.filter((v) => v.photoSourceTier !== 'Drive Terkurasi');
    const catalogFallback = visits.filter((v) => v.photoSourceTier === 'Katalog Fallback');
    const rawTypeform = visits.filter((v) => v.photoSourceTier === 'Raw Typeform (Belum Dikurasi)');
    const noPhotos = visits.filter((v) => v.photos.length === 0);

    // Duplicate store + date pairs
    const seenStoreDate = new Map<string, VisitRecord[]>();
    for (const v of visits) {
      const key = `${v.idStore}|${v.tanggalIso}`;
      if (!v.tanggalIso) continue;
      const list = seenStoreDate.get(key) ?? [];
      list.push(v);
      seenStoreDate.set(key, list);
    }
    const duplicates = Array.from(seenStoreDate.values()).filter((list) => list.length > 1);

    return { unmapped, zeroCurated, catalogFallback, rawTypeform, noPhotos, duplicates };
  }, [visits]);

  return (
    <div className="space-y-5">
      {/* Data Health Flags */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Belum Dipetakan</span>
            {healthFlags.unmapped.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            )}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {healthFlags.unmapped.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {healthFlags.unmapped.length === 0
              ? 'Semua nama store cocok Referensi Store'
              : 'Baris Typeform baru perlu pemetaan'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Belum Ada Foto Drive</span>
            {healthFlags.zeroCurated.length > 0 ? (
              <Info className="w-4 h-4 text-amber-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            )}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {healthFlags.zeroCurated.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {healthFlags.catalogFallback.length} katalog · {healthFlags.rawTypeform.length} Typeform · {healthFlags.noPhotos.length} kosong
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Potensi Duplikat Tanggal</span>
            {healthFlags.duplicates.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            )}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {healthFlags.duplicates.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Pasangan store + tanggal kunjungan sama
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs font-medium text-slate-500">Observer Aktif</span>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {observerSummary.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            Rata-rata {observerSummary.length > 0 ? (visits.length / observerSummary.length).toFixed(1) : '0'} kunjungan/orang
          </p>
        </div>
      </section>

      {/* Actionable Anomaly Details (only shown when anomalies exist) */}
      {(healthFlags.unmapped.length > 0 || healthFlags.duplicates.length > 0) && (
        <section className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-950 space-y-1.5">
          {healthFlags.unmapped.length > 0 && (
            <p>
              <span className="font-semibold">Perlu Pemetaan Store ({healthFlags.unmapped.length}): </span>
              {healthFlags.unmapped.map((v) => `${v.namaStoreRaw} (${v.tanggalDisplay})`).join(', ')}
            </p>
          )}
          {healthFlags.duplicates.length > 0 && (
            <p>
              <span className="font-semibold">Tanggal Kunjungan Ganda ({healthFlags.duplicates.length} pasangan): </span>
              {healthFlags.duplicates
                .map((grp) => `${grp[0].namaStoreBaku} · ${grp[0].tanggalDisplay} (${grp.length}x)`)
                .join(' — ')}
            </p>
          )}
        </section>
      )}

      {/* Observer Activity & Calibration Table (Anonymized for public privacy) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Kalibrasi Skor per Observer (Anonim)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nama asli observer disembunyikan untuk privasi publik. Pantau deviasi skor terhadap rata-rata nasional (deteksi leniency/strict bias) berdasarkan kode anonim.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="text-left px-3 py-2.5">Kode Observer</th>
                <th className="text-right px-3 py-2.5">Kunjungan</th>
                <th className="text-right px-3 py-2.5">Store Unik</th>
                <th className="text-right px-3 py-2.5">Rata-rata Skor</th>
                <th className="text-right px-3 py-2.5">Deviasi vs Nasional</th>
                <th className="text-right px-3 py-2.5">Total Foto</th>
                <th className="text-right px-3 py-2.5">Avg Kelengkapan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {observerSummary.map((obs) => (
                <tr key={obs.name} className="hover:bg-slate-50 transition-colors">
                  <td className="px-3 py-2.5 font-medium text-slate-900">{obs.name}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">{obs.visitCount}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">{obs.uniqueStores}</td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatScore(obs.avgScore)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                      obs.bias === null
                        ? 'text-slate-400'
                        : obs.bias > 3
                          ? 'text-emerald-700'
                          : obs.bias < -3
                            ? 'text-red-600'
                            : 'text-slate-500'
                    }`}
                  >
                    {obs.bias === null ? '—' : `${obs.bias > 0 ? '+' : ''}${obs.bias.toFixed(1)}`}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">{obs.totalPhotos}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {obs.avgPhoto !== null ? `${Math.round(obs.avgPhoto)}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Coverage & Completeness Audit Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Audit Cakupan & Kelengkapan Dokumentasi per Kunjungan</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {visits.length} baris kunjungan terperiksa (klik store untuk melihat foto & kategori yang kurang)
          </p>
        </div>

        <div className="overflow-auto max-h-[480px] border border-slate-200 rounded-md">
          <table className="w-full text-xs border-collapse min-w-[980px]">
            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="text-left px-3 py-2.5">Store & Siklus</th>
                <th className="text-left px-2.5 py-2.5 whitespace-nowrap">Tanggal</th>
                <th className="text-left px-2.5 py-2.5 whitespace-nowrap">Status Pemetaan</th>
                <th className="text-left px-2.5 py-2.5 whitespace-nowrap">Sumber Foto</th>
                <th className="text-left px-2.5 py-2.5">Status Dokumentasi</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Foto</th>
                <th className="text-right px-2.5 py-2.5 whitespace-nowrap">Lengkap</th>
                <th className="text-left px-2.5 py-2.5">Kategori Belum Terdokumentasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visits.map((v) => (
                <tr
                  key={v.visitId}
                  onClick={() => onSelectStore(v.idStore, v.visitId)}
                  className="hover:bg-orange-50/50 transition-colors cursor-pointer"
                >
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{v.namaStoreBaku}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {v.idStore} · {v.siklusKunjungan}
                    </div>
                  </td>
                  <td className="px-2.5 py-2 text-slate-600 tabular-nums whitespace-nowrap">{v.tanggalDisplay}</td>
                  <td className={`px-2.5 py-2 whitespace-nowrap font-medium ${v.isUnmapped ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {v.isUnmapped ? 'New / Pending' : v.statusPemetaanStore || 'Terpetakan'}
                  </td>
                  <td className="px-2.5 py-2 text-slate-600 whitespace-nowrap">{v.photoSourceTier}</td>
                  <td className="px-2.5 py-2 text-slate-600 max-w-[180px] truncate" title={v.statusDokumentasi}>
                    {v.statusDokumentasi}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-800">{v.photos.length}</td>
                  <td className="px-2.5 py-2 text-right font-mono tabular-nums text-slate-800">
                    {v.kelengkapanFotoPct !== null ? `${Math.round(v.kelengkapanFotoPct)}%` : '—'}
                  </td>
                  <td className="px-2.5 py-2 text-slate-500 max-w-[260px] truncate" title={v.kategoriBelumTerdokumentasi.join(', ')}>
                    {v.kategoriBelumTerdokumentasi.length > 0 ? v.kategoriBelumTerdokumentasi.join(', ') : 'Lengkap semua'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
