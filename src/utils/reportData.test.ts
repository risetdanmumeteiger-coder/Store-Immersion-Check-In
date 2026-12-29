import assert from 'node:assert/strict';
import test from 'node:test';
import { StoreDeltaRecord, VisitRecord } from '../types/immersion';
import { buildReportSummary, pdfText } from './reportData';

function makeVisit(overrides: Partial<VisitRecord>): VisitRecord {
  return {
    visitId: 'V1',
    token: 'TOK1',
    observerCode: 'OBS-SECRET-99',
    tanggalRaw: '6/25/2026',
    tanggalIso: '2026-06-25',
    tanggalDisplay: '25 Jun 2026',
    tanggalTimestamp: Date.parse('2026-06-25'),
    submittedAtRaw: '',
    jamRaw: '14:00',
    jamKunjungan: 'Siang',
    namaStoreRaw: 'EIGER Store Test',
    idStore: 'EGR-001',
    namaStoreBaku: 'EIGER Store Test',
    kotaBaku: 'Bandung',
    jenisStore: 'Store',
    isUnmapped: false,
    statusPemetaanStore: 'Mapped',
    trafficRaw: 'Normal',
    trafficLevel: 'Normal',
    antreRaw: '1-2 menit',
    queueBucket: '1–2 menit',
    insightKunci: 'Display rak size run kurang rapi dan lampu fitting room mati',
    keywordTags: ['stok-display', 'lighting-ambience'],
    siklusKunjungan: 'S1-K1',
    siklusOrder: 1,
    visitSeqLabel: 'Kunjungan 1',
    isLatestForStore: true,
    rawIndicators: {},
    scores: {
      pintuMasuk: 4,
      lighting: 3,
      ambience: 4,
      kasir: 4,
      kebersihanUtama: 4,
      kebersihanFitting: null, // N/A
      kerapianKasir: 4,
      mudahPaham: 4,
      displayRapi: 3,
      priceTag: 4,
      rakSizeRun: 2,
      stokDisplay: 4,
      adaStaf: 5,
      stafProaktif: 5,
    },
    pillarScores: { readiness: 75, cleanliness: 80, display: 65, service: 93.3 },
    overallIndex: 78.3,
    scoreBand: 'Good / Stabil',
    hasLowIndicator: true,
    photos: [],
    photoSourceTier: 'Drive Terkurasi',
    driveFolderUrl: '',
    statusDokumentasi: 'Lengkap',
    jumlahFotoGaleri: 0,
    kelengkapanFotoPct: 80,
    kategoriTersedia: [],
    kategoriBelumTerdokumentasi: [],
    ...overrides,
  };
}

test('pdfText sanitizes non-WinAnsi Unicode characters cleanly', () => {
  assert.equal(pdfText('Δ K2 vs K1: +2.1 ↑ | ≤ 2 · ≥ 85 – OK'), 'Delta K2 vs K1: +2.1 (+) | <= 2 | >= 85 - OK');
  assert.equal(pdfText(null), '-');
});

test('buildReportSummary calculates accurate metrics, excludes N/A, leaks no observer PII, and builds narratives', () => {
  const v1 = makeVisit({ visitId: 'V1', idStore: 'EGR-001', overallIndex: 68, scoreBand: 'Priority Action', jenisStore: 'Store' });
  const v2 = makeVisit({
    visitId: 'V2',
    idStore: 'EGR-002',
    namaStoreBaku: 'EIGER Flagship A',
    kotaBaku: 'Jakarta',
    jenisStore: 'Flagship',
    tanggalIso: '2026-07-10',
    tanggalDisplay: '10 Jul 2026',
    overallIndex: 90,
    scoreBand: 'Excellent',
    hasLowIndicator: false,
    scores: {
      pintuMasuk: 5, lighting: 5, ambience: 5, kasir: 4,
      kebersihanUtama: 5, kebersihanFitting: 5, kerapianKasir: 4,
      mudahPaham: 4, displayRapi: 5, priceTag: 4, rakSizeRun: 4,
      stokDisplay: 5, adaStaf: 5, stafProaktif: 5,
    },
    pillarScores: { readiness: 95, cleanliness: 93.3, display: 85, service: 100 },
  });

  const delta: StoreDeltaRecord = {
    idStore: 'EGR-001',
    namaStoreBaku: 'EIGER Store Test',
    kotaBaku: 'Bandung',
    jenisStore: 'Store',
    visitsCount: 2,
    allVisits: [v1, v2],
    previousVisit: v1,
    latestVisit: v2,
    deltaTotal: -4.2,
    deltaPillars: { readiness: -5, cleanliness: 0, display: -10, service: -2 },
    classification: 'Menurun',
  };

  const summary = buildReportSummary([v1, v2], [delta], 820, { scopeLabel: 'Tes Filter', generatedAt: '28 Des 2026' });

  assert.equal(summary.totalVisits, 2);
  assert.equal(summary.uniqueStores, 2);
  assert.equal(summary.overallScore, 79);
  assert.equal(summary.priorityWatchlistStores, 1);
  assert.equal(summary.totalCuratedPhotos, 820);
  assert.equal(summary.weakestIndicator?.key, 'rakSizeRun');
  assert.equal(summary.indicatorDistributions.find((i) => i.key === 'kebersihanFitting')?.naCount, 1);
  assert.equal(summary.executiveNarratives.length, 4);
  assert.equal(summary.actionItems.length, 4);
  assert.ok(summary.segmentNarrative.includes('Flagship'));

  // Zero observer PII anywhere in serialized report summary
  const serialized = JSON.stringify(summary);
  assert.equal(serialized.includes('OBS-SECRET-99'), false);
});
