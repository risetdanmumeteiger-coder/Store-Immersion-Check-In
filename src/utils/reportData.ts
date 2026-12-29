import { PillarKey, ScoreBand, StoreDeltaRecord, VisitRecord } from '../types/immersion';
import { average, INDICATORS, ISSUE_KEYWORD_THEMES, PILLAR_META, round1 } from './scoring';
import {
  computeIndicatorDistributions,
  computePillarSummaries,
  computeStoreTypeGroupedData,
  IndicatorDistributionRow,
  PillarSummaryItem,
} from './scoringStats';
import { buildScoreTrendSeries, ScoreTrendPoint } from './trendStats';
import { extractWordCloudTerms, WordCloudItem } from './wordcloud';

export interface ReportCityRow {
  city: string;
  storeCount: number;
  visitCount: number;
  overall: number | null;
  readiness: number | null;
  cleanliness: number | null;
  display: number | null;
  service: number | null;
}

export interface ReportTrafficRow {
  level: string;
  count: number;
  overall: number | null;
  cleanliness: number | null;
  stafProaktif: number | null;
}

export interface ReportQueueRow {
  bucket: string;
  count: number;
  pct: number;
}

export interface ReportWatchlistRow {
  idStore: string;
  storeName: string;
  city: string;
  cycleDate: string;
  overall: number | null;
  weakIndicators: string;
  deltaTotal: number | null;
  status: string;
}

export interface ReportQuoteItem {
  storeName: string;
  city: string;
  cycleDate: string;
  overall: number | null;
  snippet: string;
  themes: string;
}

export interface ReportActionItem {
  pillarLabel: string;
  focusFinding: string;
  recommendation: string;
  owner: string;
  priority: 'P1 Kritis' | 'P2 Tinggi' | 'P3 Jaga';
}

export interface ReportDeltaRow {
  idStore: string;
  namaStoreBaku: string;
  kotaBaku: string;
  prevOverall: number | null;
  latestOverall: number | null;
  deltaTotal: number | null;
  deltaPillars: Record<PillarKey, number | null>;
  classification: StoreDeltaRecord['classification'];
}

export interface ReportSummaryPayload {
  generatedAt: string;
  scopeLabel: string;
  dateRangeLabel: string;
  totalVisits: number;
  uniqueStores: number;
  overallScore: number | null;
  overallBand: ScoreBand | null;
  excellentCount: number;
  stableCount: number;
  priorityCount: number;
  priorityWatchlistStores: number;
  belowTargetStores: number;
  avgDelta: number | null;
  multiVisitCount: number;
  improvedCount: number;
  stableDeltaCount: number;
  declinedCount: number;
  avgPhotoCompleteness: number | null;
  totalPhotosInView: number;
  totalCuratedPhotos: number;
  weakestIndicator: IndicatorDistributionRow | null;
  strongestIndicator: IndicatorDistributionRow | null;
  pillarSummaries: PillarSummaryItem[];
  indicatorDistributions: IndicatorDistributionRow[];
  trendSeries: ScoreTrendPoint[];
  cityRows: ReportCityRow[];
  storeTypeData: ReturnType<typeof computeStoreTypeGroupedData>;
  trafficRows: ReportTrafficRow[];
  queueRows: ReportQueueRow[];
  deltas: ReportDeltaRow[];
  watchlist: ReportWatchlistRow[];
  topKeywords: WordCloudItem[];
  representativeQuotes: ReportQuoteItem[];
  executiveNarratives: string[];
  segmentNarrative: string;
  actionItems: ReportActionItem[];
}

/**
 * Sanitize text for standard PDF Helvetica font (WinAnsi / Latin-1) so glyphs never render broken.
 */
export function pdfText(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '-';
  return String(input)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/\u0394/g, 'Delta ')
    .replace(/\u2191/g, '(+)')
    .replace(/\u2193/g, '(-)')
    .replace(/\u2192/g, '->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatScoreSafe(val: number | null): string {
  return val !== null && Number.isFinite(val) ? val.toFixed(1) : 'N/A';
}

function formatDeltaSafe(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '-';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}`;
}

function truncateQuote(text: string, maxLen = 155): string {
  const clean = pdfText(text);
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > 80 ? cut.slice(0, lastSpace) : cut}...`;
}

function buildActionRecommendation(pillarKey: PillarKey, weakest: IndicatorDistributionRow | null): Omit<ReportActionItem, 'priority' | 'pillarLabel'> {
  const weakNote = weakest
    ? `${weakest.shortLabel} (${formatScoreSafe(weakest.score100)}, ${weakest.bottomTwoPct}% skor 1-2)`
    : 'N/A';

  switch (pillarKey) {
    case 'display':
      return {
        focusFinding: `Titik lemah: ${weakNote}`,
        recommendation:
          'Lakukan audit rak size run & kelengkapan price tag mingguan; rapikan lorong akses serta standarisasi signage zona.',
        owner: 'VM / Marketing',
      };
    case 'readiness':
      return {
        focusFinding: `Titik lemah: ${weakNote}`,
        recommendation:
          'Terapkan checklist buka toko (lampu mati, suhu AC, musik, pintu masuk) dan pastikan kesiapan perangkat kasir sebelum jam buka.',
        owner: 'Spatial / Ops',
      };
    case 'cleanliness':
      return {
        focusFinding: `Titik lemah: ${weakNote}`,
        recommendation:
          'Jadwalkan inspeksi kebersihan per shift (lantai, kaca, meja kasir, dan fitting room bebas barang tertinggal).',
        owner: 'Retail Ops',
      };
    case 'service':
      return {
        focusFinding: `Titik lemah: ${weakNote}`,
        recommendation:
          'Perkuat briefing harian sapaan proaktif staf (aturan 30 detik), jaga penempatan staf lantai, dan refill stok display kosong.',
        owner: 'Store Mgr / HR',
      };
  }
}

export function buildReportSummary(
  visits: VisitRecord[],
  storeDeltas: StoreDeltaRecord[],
  totalCuratedPhotos: number,
  options: { scopeLabel?: string; generatedAt?: string } = {},
): ReportSummaryPayload {
  const scopeLabel = options.scopeLabel?.trim() || 'Seluruh Jaringan Store (Nasional)';
  const generatedAt =
    options.generatedAt ||
    new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

  const overallScore = round1(average(visits.map((v) => v.overallIndex)));
  const overallBand: ScoreBand | null =
    overallScore === null
      ? null
      : overallScore >= 85
        ? 'Excellent'
        : overallScore >= 70
          ? 'Good / Stabil'
          : 'Priority Action';

  const uniqueStores = new Set(visits.map((v) => v.idStore)).size;
  const activeStoreIds = new Set(visits.map((v) => v.idStore));
  const relevantDeltas = storeDeltas
    .filter((d) => activeStoreIds.has(d.idStore))
    .sort((a, b) => (a.deltaTotal ?? 999) - (b.deltaTotal ?? 999));

  const excellentCount = visits.filter((v) => v.scoreBand === 'Excellent').length;
  const stableCount = visits.filter((v) => v.scoreBand === 'Good / Stabil').length;
  const priorityCount = visits.filter((v) => v.scoreBand === 'Priority Action').length;
  const priorityWatchlistStores = new Set(
    visits
      .filter((v) => (v.overallIndex !== null && v.overallIndex < 70) || v.hasLowIndicator)
      .map((v) => v.idStore),
  ).size;
  const belowTargetStores = new Set(
    visits.filter((v) => v.overallIndex !== null && v.overallIndex < 70).map((v) => v.idStore),
  ).size;

  const avgDelta = round1(average(relevantDeltas.map((d) => d.deltaTotal)));
  const improvedCount = relevantDeltas.filter((d) => d.classification === 'Membaik').length;
  const stableDeltaCount = relevantDeltas.filter((d) => d.classification === 'Stabil').length;
  const declinedCount = relevantDeltas.filter((d) => d.classification === 'Menurun').length;

  const avgPhotoCompleteness = round1(average(visits.map((v) => v.kelengkapanFotoPct)));
  const totalPhotosInView = visits.reduce((sum, v) => sum + v.photos.length, 0);

  const pillarSummaries = computePillarSummaries(visits);
  const indicatorDistributions = computeIndicatorDistributions(visits).sort(
    (a, b) => (a.score100 ?? 999) - (b.score100 ?? 999),
  );
  const weakestIndicator = indicatorDistributions[0] ?? null;
  const strongestIndicator = indicatorDistributions[indicatorDistributions.length - 1] ?? null;

  const trendSeries = buildScoreTrendSeries(visits);
  const dateRangeLabel =
    trendSeries.length === 0
      ? '-'
      : trendSeries.length === 1
        ? trendSeries[0].dateLabel
        : `${trendSeries[0].dateLabel} - ${trendSeries[trendSeries.length - 1].dateLabel}`;

  // City Matrix (sorted descending by Overall)
  const cityGroups = new Map<string, VisitRecord[]>();
  for (const v of visits) {
    const list = cityGroups.get(v.kotaBaku) ?? [];
    list.push(v);
    cityGroups.set(v.kotaBaku, list);
  }
  const cityRows: ReportCityRow[] = Array.from(cityGroups.entries())
    .map(([city, list]) => ({
      city,
      storeCount: new Set(list.map((v) => v.idStore)).size,
      visitCount: list.length,
      overall: round1(average(list.map((v) => v.overallIndex))),
      readiness: round1(average(list.map((v) => v.pillarScores.readiness))),
      cleanliness: round1(average(list.map((v) => v.pillarScores.cleanliness))),
      display: round1(average(list.map((v) => v.pillarScores.display))),
      service: round1(average(list.map((v) => v.pillarScores.service))),
    }))
    .sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));

  const storeTypeData = computeStoreTypeGroupedData(visits);

  const trafficRows: ReportTrafficRow[] = ['Sepi', 'Normal', 'Ramai'].map((level) => {
    const list = visits.filter((v) => v.trafficLevel === level);
    return {
      level,
      count: list.length,
      overall: round1(average(list.map((v) => v.overallIndex))),
      cleanliness: round1(average(list.map((v) => v.pillarScores.cleanliness))),
      stafProaktif: round1(
        average(list.map((v) => (v.scores.stafProaktif !== null ? (v.scores.stafProaktif / 5) * 100 : null))),
      ),
    };
  });

  const queueRows: ReportQueueRow[] = ['< 1 menit', '1–2 menit', '3–5 menit', '> 5 menit'].map((bucket) => {
    const count = visits.filter((v) => v.queueBucket === bucket).length;
    return {
      bucket: pdfText(bucket),
      count,
      pct: visits.length > 0 ? Math.round((count / visits.length) * 100) : 0,
    };
  });

  // Watchlist top 12 lowest / with indicator <= 2
  const deltaByStore = new Map(storeDeltas.map((d) => [d.idStore, d.deltaTotal]));
  const watchlist: ReportWatchlistRow[] = [...visits]
    .sort((a, b) => {
      const aScore = a.overallIndex ?? 999;
      const bScore = b.overallIndex ?? 999;
      if (aScore !== bScore) return aScore - bScore;
      return (deltaByStore.get(a.idStore) ?? 0) - (deltaByStore.get(b.idStore) ?? 0);
    })
    .slice(0, 12)
    .map((v) => {
      const lows = INDICATORS.filter((ind) => {
        const sc = v.scores[ind.key];
        return sc !== null && sc <= 2;
      }).map((ind) => `${ind.shortLabel}(${v.scores[ind.key]})`);
      return {
        idStore: v.idStore,
        storeName: pdfText(v.namaStoreBaku),
        city: pdfText(v.kotaBaku),
        cycleDate: `${v.siklusKunjungan} | ${v.tanggalDisplay}`,
        overall: v.overallIndex,
        weakIndicators: lows.length > 0 ? lows.slice(0, 3).join(', ') + (lows.length > 3 ? ` +${lows.length - 3}` : '') : '-',
        deltaTotal: deltaByStore.get(v.idStore) ?? null,
        status:
          v.scoreBand === 'Priority Action'
            ? 'Priority'
            : v.scoreBand === 'Good / Stabil'
              ? 'Stabil'
              : v.scoreBand === 'Excellent'
                ? 'Excellent'
                : 'N/A',
      };
    });

  // Voice of Mystery Shopper
  const notes = visits.map((v) => v.insightKunci).filter((n) => n && n.trim() !== '');
  const topKeywords = extractWordCloudTerms(notes, { maxWords: 12, onlyThemeWords: false });

  const representativeQuotes: ReportQuoteItem[] = [...visits]
    .filter((v) => v.insightKunci && v.insightKunci.trim().length > 20)
    .sort((a, b) => (a.overallIndex ?? 999) - (b.overallIndex ?? 999))
    .slice(0, 4)
    .map((v) => ({
      storeName: pdfText(v.namaStoreBaku),
      city: pdfText(v.kotaBaku),
      cycleDate: `${v.siklusKunjungan} | ${v.tanggalDisplay}`,
      overall: v.overallIndex,
      snippet: truncateQuote(v.insightKunci, 155),
      themes:
        v.keywordTags.length > 0
          ? v.keywordTags
              .map((id) =>
                ISSUE_KEYWORD_THEMES.find((t) => t.id === id)
                  ?.label.split(' ')[0]
                  .replace(/[,/&]+$/g, ''),
              )
              .filter(Boolean)
              .join(', ')
          : 'Umum',
    }));

  // Data-driven Executive Narratives
  const sortedPillars = [...pillarSummaries].sort((a, b) => (a.score100 ?? 999) - (b.score100 ?? 999));
  const lowestPillar = sortedPillars[0];
  const highestPillar = sortedPillars[sortedPillars.length - 1];
  const gapToTarget = overallScore !== null ? round1(85 - overallScore) : null;
  const flagship = storeTypeData.find((d) => d.jenis === 'Flagship');
  const regularStore = storeTypeData.find((d) => d.jenis === 'Store');

  const executiveNarratives: string[] = [];
  executiveNarratives.push(
    overallScore !== null
      ? `Skor keseluruhan berada di ${formatScoreSafe(overallScore)}/100 (${overallBand === 'Good / Stabil' ? 'Stabil' : overallBand})${
          gapToTarget !== null && gapToTarget > 0 ? `, selisih ${gapToTarget.toFixed(1)} poin menuju target Excellent (85).` : ', sudah melampaui target Excellent (85).'
        } Sebaran: ${excellentCount} Excellent (${visits.length ? Math.round((excellentCount / visits.length) * 100) : 0}%), ${stableCount} Stabil, dan ${priorityCount} Priority Action.`
      : 'Belum ada nilai skor valid pada cakupan filter saat ini.',
  );

  if (lowestPillar && highestPillar) {
    executiveNarratives.push(
      `Pilar terkuat adalah ${highestPillar.label} (${formatScoreSafe(highestPillar.score100)}), sedangkan pilar terlemah adalah ${lowestPillar.label} (${formatScoreSafe(lowestPillar.score100)}). Bottleneck utama ada di ${weakestIndicator ? `${weakestIndicator.label} (${formatScoreSafe(weakestIndicator.score100)}, ${weakestIndicator.bottomTwoPct}% respons skor 1-2)` : '-'}${strongestIndicator ? `; kekuatan utama di ${strongestIndicator.label} (${formatScoreSafe(strongestIndicator.score100)}).` : '.'}`,
    );
  }

  if (relevantDeltas.length > 0 && avgDelta !== null) {
    executiveNarratives.push(
      `Pada ${relevantDeltas.length} store multi-visit, rata-rata perubahan kunjungan terbaru vs awal adalah ${formatDeltaSafe(avgDelta)} poin (${improvedCount} membaik, ${stableDeltaCount} stabil, ${declinedCount} menurun). ${
        declinedCount > improvedCount
          ? 'Diperlukan retensi standar eksekusi agar perbaikan K1 tidak menurun saat kunjungan ulang.'
          : 'Momentum perbaikan antar kunjungan menunjukkan tren positif yang perlu dijaga konsistensinya.'
      }`,
    );
  } else {
    executiveNarratives.push(
      `Belum tersedia store dengan kunjungan berulang (>1) pada cakupan filter saat ini. Fokus utama diarahkan ke ${priorityWatchlistStores} store di Priority Watchlist.`,
    );
  }

  const topWordSummary = topKeywords.slice(0, 4).map((k) => `"${k.text}"`).join(', ');
  executiveNarratives.push(
    `Dari ${notes.length} catatan lapangan, kata kunci paling dominan adalah ${topWordSummary || '-'}. Dokumentasi foto (${avgPhotoCompleteness !== null ? `${Math.round(avgPhotoCompleteness)}%` : '-'} rata-rata; ${totalCuratedPhotos} foto terkurasi unik) dipisahkan murni sebagai bukti visual non-skor.`,
  );

  // Segment Narrative
  const citiesWithMin2 = cityRows.filter((c) => c.visitCount >= 2);
  const topCity = (citiesWithMin2.length > 0 ? citiesWithMin2 : cityRows)[0];
  const bottomCity = (citiesWithMin2.length > 0 ? citiesWithMin2 : cityRows).slice(-1)[0];
  const trafficHigh = trafficRows.find((t) => t.level === 'Ramai');
  const trafficNormal = trafficRows.find((t) => t.level === 'Normal');
  const fastQueue = queueRows.filter((q) => q.bucket.includes('< 1') || q.bucket.includes('1-2')).reduce((s, q) => s + q.pct, 0);

  const segmentParts: string[] = [];
  if (flagship && regularStore) {
    const diff = (flagship.Overall - regularStore.Overall).toFixed(1);
    segmentParts.push(
      `Flagship (${flagship.Overall.toFixed(1)}, n=${flagship.n}) unggul ${Number(diff) >= 0 ? '+' : ''}${diff} poin dibanding Store reguler (${regularStore.Overall.toFixed(1)}, n=${regularStore.n}).`,
    );
  }
  if (topCity && bottomCity && topCity.city !== bottomCity.city) {
    segmentParts.push(
      `Kota terbaik (min. 2 visit): ${topCity.city} (${formatScoreSafe(topCity.overall)}); perlu perhatian: ${bottomCity.city} (${formatScoreSafe(bottomCity.overall)}).`,
    );
  }
  if (trafficHigh && trafficNormal && trafficHigh.count > 0 && trafficNormal.count > 0) {
    segmentParts.push(
      `Saat traffic Ramai, skor berada di ${formatScoreSafe(trafficHigh.overall)} vs Normal ${formatScoreSafe(trafficNormal.overall)}; ${fastQueue}% transaksi antre <=2 menit.`,
    );
  }
  const segmentNarrative = segmentParts.join(' ') || 'Ringkasan segmen dihitung berdasarkan filter aktif saat laporan diunduh.';

  // Action items ordered by lowest pillar score first
  const actionItems: ReportActionItem[] = sortedPillars.map((p, idx) => {
    const weakestInPillar =
      indicatorDistributions.filter((i) => i.pillar === p.key).sort((a, b) => (a.score100 ?? 999) - (b.score100 ?? 999))[0] ??
      null;
    const rec = buildActionRecommendation(p.key, weakestInPillar);
    const priority: ReportActionItem['priority'] =
      p.score100 !== null && p.score100 < 75
        ? 'P1 Kritis'
        : idx < 2 || (p.score100 !== null && p.score100 < 85)
          ? 'P2 Tinggi'
          : 'P3 Jaga';
    return {
      pillarLabel: `${p.label} (${formatScoreSafe(p.score100)})`,
      ...rec,
      priority,
    };
  });

  return {
    generatedAt,
    scopeLabel: pdfText(scopeLabel),
    dateRangeLabel: pdfText(dateRangeLabel),
    totalVisits: visits.length,
    uniqueStores,
    overallScore,
    overallBand,
    excellentCount,
    stableCount,
    priorityCount,
    priorityWatchlistStores,
    belowTargetStores,
    avgDelta,
    multiVisitCount: relevantDeltas.length,
    improvedCount,
    stableDeltaCount,
    declinedCount,
    avgPhotoCompleteness,
    totalPhotosInView,
    totalCuratedPhotos,
    weakestIndicator,
    strongestIndicator,
    pillarSummaries,
    indicatorDistributions,
    trendSeries,
    cityRows,
    storeTypeData,
    trafficRows,
    queueRows,
    deltas: relevantDeltas.map((d) => ({
      idStore: d.idStore,
      namaStoreBaku: pdfText(d.namaStoreBaku),
      kotaBaku: pdfText(d.kotaBaku),
      prevOverall: d.previousVisit.overallIndex,
      latestOverall: d.latestVisit.overallIndex,
      deltaTotal: d.deltaTotal,
      deltaPillars: d.deltaPillars,
      classification: d.classification,
    })),
    watchlist,
    topKeywords,
    representativeQuotes,
    executiveNarratives: executiveNarratives.map(pdfText),
    segmentNarrative: pdfText(segmentNarrative),
    actionItems,
  };
}
