import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeIndicatorDistributions,
  computePillarSummaries,
  computeStoreTypeGroupedData,
  getScore100CellClass,
  getScore5CellClass,
} from './scoringStats';
import { buildEnrichedDataset } from './scoring';

test('computeIndicatorDistributions strictly excludes null/N/A from denominator and computes accurate 1-5 percentages', () => {
  const checkInRows: Record<string, string>[] = [
    {
      Nama: 'A',
      'Tanggal Kunjungan': '4/21/2026',
      'Nama Store - Kota': 'Store 1',
      'ID Store': 'EGR-1',
      'Kebersihan Fitting Room': 'Sangat bersih/rapi', // 5
      Token: 'v1',
    },
    {
      Nama: 'B',
      'Tanggal Kunjungan': '4/22/2026',
      'Nama Store - Kota': 'Store 2',
      'ID Store': 'EGR-2',
      'Kebersihan Fitting Room': 'Kurang bersih', // 2
      Token: 'v2',
    },
    {
      Nama: 'C',
      'Tanggal Kunjungan': '4/23/2026',
      'Nama Store - Kota': 'Store 3',
      'ID Store': 'EGR-3',
      'Kebersihan Fitting Room': 'Tidak Terlihat / Tidak Diakses', // N/A (null)
      Token: 'v3',
    },
    {
      Nama: 'D',
      'Tanggal Kunjungan': '4/24/2026',
      'Nama Store - Kota': 'Store 4',
      'ID Store': 'EGR-4',
      'Kebersihan Fitting Room': '-', // N/A (null)
      Token: 'v4',
    },
  ];

  const { visits } = buildEnrichedDataset(checkInRows, [], [], []);
  const dist = computeIndicatorDistributions(visits);
  const fitting = dist.find((d) => d.key === 'kebersihanFitting')!;

  assert.equal(fitting.validCount, 2);
  assert.equal(fitting.naCount, 2);
  assert.equal(fitting.s5Count, 1);
  assert.equal(fitting.s2Count, 1);
  assert.equal(fitting.s5Pct, 50);
  assert.equal(fitting.s2Pct, 50);
  assert.equal(fitting.topBoxPct, 50);
  assert.equal(fitting.bottomTwoPct, 50);
  assert.equal(fitting.avg5, 3.5);
  assert.equal(fitting.score100, 70);
});

test('computePillarSummaries and computeStoreTypeGroupedData preserve exact averages and null cell styles', () => {
  const refRows = [
    { 'Nama Store Asli': 'FS', 'ID Store': 'EGR-F', 'Nama Store Baku': 'FS', 'Kota Baku': 'Bandung', 'Jenis Store': 'Flagship', 'Status Pemetaan': 'Terpetakan' },
    { 'Nama Store Asli': 'ST', 'ID Store': 'EGR-S', 'Nama Store Baku': 'ST', 'Kota Baku': 'Jakarta', 'Jenis Store': 'Store', 'Status Pemetaan': 'Terpetakan' },
  ];
  const checkInRows: Record<string, string>[] = [
    { 'Tanggal Kunjungan': '4/21/2026', 'Nama Store - Kota': 'FS', 'Pintu Masuk': 'Sangat Siap / Excellent', Token: 't1' },
    { 'Tanggal Kunjungan': '4/22/2026', 'Nama Store - Kota': 'ST', 'Pintu Masuk': 'Cukup', Token: 't2' },
  ];
  const { visits } = buildEnrichedDataset(checkInRows, [], [], refRows);
  const pillars = computePillarSummaries(visits);
  const readiness = pillars.find((p) => p.key === 'readiness')!;
  assert.equal(readiness.score100, 80); // (100 + 60) / 2
  assert.equal(readiness.validCount, 2);
  assert.equal(readiness.band, 'Good / Stabil');

  const grouped = computeStoreTypeGroupedData(visits);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].jenis, 'Flagship');
  assert.equal(grouped[0].Overall, 100);
  assert.equal(grouped[1].jenis, 'Store');
  assert.equal(grouped[1].Overall, 60);

  assert.ok(getScore100CellClass(null).includes('slate-100'));
  assert.ok(getScore5CellClass(null).includes('slate-100'));
  assert.ok(getScore5CellClass(1).includes('red-100'));
  assert.ok(getScore5CellClass(5).includes('emerald-100'));
});

test('computeVisitIndicatorSummary computes accurate average and median while excluding N/A', async () => {
  const { computeVisitIndicatorSummary } = await import('./scoringStats');

  // Skewed profile: thirteen 5s and one 1 -> average pulled down, median stays 5
  const skewedScores: Record<string, number | null> = {
    pintuMasuk: 5,
    lighting: 5,
    ambience: 5,
    kasir: 5,
    kebersihanUtama: 5,
    kebersihanFitting: 5,
    kerapianKasir: 5,
    mudahPaham: 5,
    displayRapi: 5,
    priceTag: 5,
    rakSizeRun: 5,
    stokDisplay: 5,
    adaStaf: 5,
    stafProaktif: 1,
  };
  const skewed = computeVisitIndicatorSummary(skewedScores);
  assert.equal(skewed.validCount, 14);
  assert.equal(skewed.naCount, 0);
  assert.equal(skewed.average5, 4.71);
  assert.equal(skewed.average100, 94.3);
  assert.equal(skewed.median5, 5);
  assert.equal(skewed.median100, 100);
  assert.equal(skewed.averageBand, 'Excellent');
  assert.equal(skewed.medianBand, 'Excellent');

  // Even valid count with N/A: [2, 3, 4, 5] -> avg = 3.5, median = 3.5
  const withNaScores: Record<string, number | null> = {
    pintuMasuk: 2,
    lighting: 3,
    ambience: 4,
    kasir: 5,
    kebersihanFitting: null,
  };
  const withNa = computeVisitIndicatorSummary(withNaScores);
  assert.equal(withNa.validCount, 4);
  assert.equal(withNa.naCount, 10);
  assert.equal(withNa.average5, 3.5);
  assert.equal(withNa.median5, 3.5);
  assert.equal(withNa.average100, 70);
  assert.equal(withNa.median100, 70);
  assert.equal(withNa.medianBand, 'Good / Stabil');

  // Odd valid count with N/A: [1, 2, 5] -> avg = 2.67, median = 2
  const oddScores: Record<string, number | null> = {
    pintuMasuk: 5,
    lighting: 1,
    ambience: 2,
  };
  const odd = computeVisitIndicatorSummary(oddScores);
  assert.equal(odd.validCount, 3);
  assert.equal(odd.average5, 2.67);
  assert.equal(odd.median5, 2);
  assert.equal(odd.averageBand, 'Priority Action');
  assert.equal(odd.medianBand, 'Priority Action');

  // All N/A -> null metrics
  const empty = computeVisitIndicatorSummary({});
  assert.equal(empty.validCount, 0);
  assert.equal(empty.naCount, 14);
  assert.equal(empty.average5, null);
  assert.equal(empty.median5, null);
  assert.equal(empty.average100, null);
  assert.equal(empty.median100, null);
  assert.equal(empty.averageBand, null);
  assert.equal(empty.medianBand, null);
});

