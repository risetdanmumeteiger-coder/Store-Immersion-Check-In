import assert from 'node:assert/strict';
import test from 'node:test';
import { VisitRecord } from '../types/immersion';
import { buildScoreTrendSeries, buildVisitDateOptions } from './trendStats';

function makeVisit(overrides: Partial<VisitRecord>): VisitRecord {
  return {
    visitId: 'V1',
    token: 'TOK1',
    observerCode: 'OBS-01',
    tanggalRaw: '6/25/2026',
    tanggalIso: '2026-06-25',
    tanggalDisplay: '25 Jun 2026',
    tanggalTimestamp: Date.parse('2026-06-25'),
    submittedAtRaw: '',
    jamRaw: '12:00',
    jamKunjungan: 'Siang',
    namaStoreRaw: 'EIGER Store A',
    idStore: 'EGR-001',
    namaStoreBaku: 'EIGER Store A',
    kotaBaku: 'Bandung',
    jenisStore: 'Store',
    isUnmapped: false,
    statusPemetaanStore: 'Mapped',
    trafficRaw: 'Normal',
    trafficLevel: 'Normal',
    antreRaw: '1-2 menit',
    queueBucket: '1–2 menit',
    insightKunci: '',
    keywordTags: [],
    siklusKunjungan: 'S1-K1',
    siklusOrder: 1,
    visitSeqLabel: 'Kunjungan 1',
    isLatestForStore: true,
    rawIndicators: {},
    scores: {},
    pillarScores: { readiness: 80, cleanliness: 80, display: 80, service: 80 },
    overallIndex: 80,
    scoreBand: 'Good / Stabil',
    hasLowIndicator: false,
    photos: [],
    photoSourceTier: 'Drive Terkurasi',
    driveFolderUrl: '',
    statusDokumentasi: 'Lengkap',
    jumlahFotoGaleri: 0,
    kelengkapanFotoPct: 100,
    kategoriTersedia: [],
    kategoriBelumTerdokumentasi: [],
    ...overrides,
  };
}

test('buildVisitDateOptions scopes dates to selected store and sorts chronologically', () => {
  const visits = [
    makeVisit({ visitId: '1', idStore: 'EGR-001', tanggalIso: '2026-08-10', tanggalDisplay: '10 Agu 2026', siklusKunjungan: 'S1-K2', overallIndex: 90 }),
    makeVisit({ visitId: '2', idStore: 'EGR-001', tanggalIso: '2026-06-25', tanggalDisplay: '25 Jun 2026', siklusKunjungan: 'S1-K1', overallIndex: 70 }),
    makeVisit({ visitId: '3', idStore: 'EGR-002', tanggalIso: '2026-07-01', tanggalDisplay: '1 Jul 2026', siklusKunjungan: 'S1-K1', overallIndex: 85 }),
    makeVisit({ visitId: '4', idStore: 'EGR-002', tanggalIso: '2026-07-01', tanggalDisplay: '1 Jul 2026', siklusKunjungan: 'S1-K1', overallIndex: 75 }),
  ];

  const allOpts = buildVisitDateOptions(visits, '');
  assert.equal(allOpts.length, 3);
  assert.deepEqual(allOpts.map((o) => o.dateIso), ['2026-06-25', '2026-07-01', '2026-08-10']);
  assert.equal(allOpts[1].visitCount, 2);
  assert.equal(allOpts[1].avgScore, 80);

  const store1Opts = buildVisitDateOptions(visits, 'EGR-001');
  assert.equal(store1Opts.length, 2);
  assert.deepEqual(store1Opts.map((o) => o.cycles[0]), ['S1-K1', 'S1-K2']);
  assert.equal(store1Opts[0].avgScore, 70);
  assert.equal(store1Opts[1].avgScore, 90);
});

test('buildScoreTrendSeries computes daily averages and excludes null/N/A scores', () => {
  const visits = [
    makeVisit({
      visitId: '1',
      tanggalIso: '2026-05-12',
      tanggalDisplay: '12 Mei 2026',
      namaStoreBaku: 'Store A',
      overallIndex: 80,
      pillarScores: { readiness: 80, cleanliness: null, display: 80, service: 80 },
    }),
    makeVisit({
      visitId: '2',
      tanggalIso: '2026-05-12',
      tanggalDisplay: '12 Mei 2026',
      namaStoreBaku: 'Store B',
      overallIndex: 90,
      pillarScores: { readiness: 100, cleanliness: 70, display: 90, service: 100 },
    }),
    makeVisit({
      visitId: '3',
      tanggalIso: '2026-05-20',
      tanggalDisplay: '20 Mei 2026',
      namaStoreBaku: 'Store A',
      overallIndex: null,
      pillarScores: { readiness: null, cleanliness: null, display: null, service: null },
    }),
  ];

  const series = buildScoreTrendSeries(visits);
  assert.equal(series.length, 2);
  assert.equal(series[0].shortDate, '12 Mei');
  assert.equal(series[0].visitCount, 2);
  assert.equal(series[0].overall, 85);
  assert.equal(series[0].cleanliness, 70); // null excluded from denominator
  assert.equal(series[0].readiness, 90);
  assert.equal(series[1].overall, null);
});
