import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, csvRowsToObjects } from './csvParser';
import {
  scoreReadiness,
  scoreCleanliness,
  scoreDisplay,
  scoreNumeric,
  normalizeTraffic,
  normalizeQueueBucket,
  normalizeTimeOfDay,
  parseFlexibleDate,
  naturalCompareFileName,
  getFirstPhotoByCategory,
  extractIssueKeywordTags,
  buildEnrichedDataset,
  exportVisitsToCSV,
  getDeltaClassification,
  IGNORED_CHECKIN_COLUMNS,
  IGNORED_DRIVE_PHOTO_COLUMNS,
} from './scoring';

test('parseCSV handles multiline quoted fields, escaped quotes, and CRLF', () => {
  const csv = [
    '"Nama","Insight","Nilai"',
    '"Budi","Line 1, with comma\nLine 2 ""quoted"" here","5"',
    '"Siti","Single line","4"',
  ].join('\r\n');

  const rows = parseCSV(csv);
  assert.equal(rows.length, 3);
  assert.equal(rows[1][0], 'Budi');
  assert.equal(rows[1][1], 'Line 1, with comma\nLine 2 "quoted" here');
  assert.equal(rows[1][2], '5');
  assert.equal(rows[2][0], 'Siti');
});

test('csvRowsToObjects trims headers and excludes ignored internal columns (check-in and N:R Drive)', () => {
  const rows = [
    [
      'ID Foto Baru',
      'Kondisi Traffic saat Kunjungan ',
      'Kolom Tidak Terpakai 1',
      'Sumber',
      'Nama File Asli',
      'URL Foto Asli',
      'Slot di Looker',
      'Link Slot Sebelumnya',
    ],
    ['p1', 'Normal — ada pengunjung', '-', 'drive', 'IMG_1.jpg', 'https://x', 'slot1', 'https://y'],
  ];
  const objs = csvRowsToObjects(rows, [
    ...IGNORED_CHECKIN_COLUMNS,
    ...IGNORED_DRIVE_PHOTO_COLUMNS,
  ]);
  assert.equal(objs.length, 1);
  assert.equal(objs[0]['Kondisi Traffic saat Kunjungan'], 'Normal — ada pengunjung');
  assert.equal('Kolom Tidak Terpakai 1' in objs[0], false);
  for (const col of IGNORED_DRIVE_PHOTO_COLUMNS) {
    assert.equal(col in objs[0], false);
  }
});

test('scoring functions handle edge cases like Sangat Tidak Siap and Tidak Terlihat', () => {
  assert.equal(scoreReadiness('Sangat Siap / Excellent'), 5);
  assert.equal(scoreReadiness('Siap / Baik'), 4);
  assert.equal(scoreReadiness('Cukup'), 3);
  assert.equal(scoreReadiness('Kurang Siap'), 2);
  assert.equal(scoreReadiness('Sangat Tidak Siap'), 1);
  assert.equal(scoreReadiness('Tidak Siap / Buruk'), 1);
  assert.equal(scoreReadiness('-'), null);
  assert.equal(scoreReadiness(''), null);

  assert.equal(scoreCleanliness('Sangat bersih/rapi'), 5);
  assert.equal(scoreCleanliness('Bersih'), 4);
  assert.equal(scoreCleanliness('Cukup bersih'), 3);
  assert.equal(scoreCleanliness('Kurang bersih'), 2);
  assert.equal(scoreCleanliness('Kotor & Berantakan'), 1);
  assert.equal(scoreCleanliness('Tidak Terlihat / Tidak Diakses'), null);

  assert.equal(scoreDisplay('Sangat tertata / Excellent'), 5);
  assert.equal(scoreDisplay('Baik'), 4);
  assert.equal(scoreDisplay('Cukup Baik'), 3);
  assert.equal(scoreDisplay('Kurang Baik'), 2);
  assert.equal(scoreDisplay('Berantakan'), 1);

  assert.equal(scoreNumeric('5'), 5);
  assert.equal(scoreNumeric('3'), 3);
  assert.equal(scoreNumeric(''), null);
});

test('parseFlexibleDate normalizes M/D/YYYY and EN/ID month names/abbreviations to YYYY-MM-DD', () => {
  assert.equal(parseFlexibleDate('4/21/2026').iso, '2026-04-21');
  assert.equal(parseFlexibleDate('21 Apr 2026').iso, '2026-04-21');
  assert.equal(parseFlexibleDate('10 May 2026').iso, '2026-05-10');
  assert.equal(parseFlexibleDate('10 Mei 2026').iso, '2026-05-10');
  assert.equal(parseFlexibleDate('23 Aug 2026').iso, '2026-08-23');
  assert.equal(parseFlexibleDate('23 Agu 2026').iso, '2026-08-23');
  assert.equal(parseFlexibleDate('23 Agustus 2026').iso, '2026-08-23');
  assert.equal(parseFlexibleDate('09 Oct 2026').iso, '2026-10-09');
  assert.equal(parseFlexibleDate('09 Okt 2026').iso, '2026-10-09');
  assert.equal(parseFlexibleDate('09 Oktober 2026').iso, '2026-10-09');
  assert.equal(parseFlexibleDate('15 Dec 2026').iso, '2026-12-15');
  assert.equal(parseFlexibleDate('15 Des 2026').iso, '2026-12-15');
  assert.equal(parseFlexibleDate('15 Desember 2026').iso, '2026-12-15');
  assert.equal(parseFlexibleDate('01 January 2026').iso, '2026-01-01');
  assert.equal(parseFlexibleDate('01 Januari 2026').iso, '2026-01-01');
  assert.equal(parseFlexibleDate('14 Februari 2026').iso, '2026-02-14');
  assert.equal(parseFlexibleDate('14 Maret 2026').iso, '2026-03-14');
});

test('context normalizers parse real sheet formats', () => {
  assert.equal(normalizeTraffic('Normal — ada pengunjung datang-pergi'), 'Normal');
  assert.equal(normalizeTraffic('Sepi — jarang ada pengunjung'), 'Sepi');
  assert.equal(normalizeTraffic('Ramai — pengunjung terlihat padat'), 'Ramai');
  assert.equal(normalizeTimeOfDay('Sore (15.00–17.59)'), 'Sore');
  assert.equal(normalizeTimeOfDay('Malam (18.00–22.00)'), 'Malam');
  assert.equal(normalizeQueueBucket('Tidak antre (0)'), '< 1 menit');
  assert.equal(normalizeQueueBucket('1–2 menit'), '1–2 menit');
  assert.equal(normalizeQueueBucket('3–5 menit'), '3–5 menit');
});

test('naturalCompareFileName and getFirstPhotoByCategory pick ascending natural first photo', () => {
  const names = ['EGR_Pintu-Masuk_10.jpg', 'EGR_Pintu-Masuk_2.jpg', 'EGR_Pintu-Masuk_1.jpg'];
  const sorted = [...names].sort(naturalCompareFileName);
  assert.deepEqual(sorted, [
    'EGR_Pintu-Masuk_1.jpg',
    'EGR_Pintu-Masuk_2.jpg',
    'EGR_Pintu-Masuk_10.jpg',
  ]);

  const first = getFirstPhotoByCategory(
    [
      {
        id: '10',
        visitId: 'v',
        kategoriFoto: 'Pintu Masuk',
        namaFile: 'EGR_Pintu-Masuk_10.jpg',
        keteranganFoto: '',
        urlGambar: 'https://a/10',
        urlFoto: 'https://a/10',
        urlFolder: '',
        tier: 'Drive Terkurasi',
        statusKurasi: '',
        catatanVerifikasi: '',
        siklusKunjungan: 'S1-K1',
      },
      {
        id: '2',
        visitId: 'v',
        kategoriFoto: 'Pintu Masuk',
        namaFile: 'EGR_Pintu-Masuk_2.jpg',
        keteranganFoto: '',
        urlGambar: 'https://a/2',
        urlFoto: 'https://a/2',
        urlFolder: '',
        tier: 'Drive Terkurasi',
        statusKurasi: '',
        catatanVerifikasi: '',
        siklusKunjungan: 'S1-K1',
      },
    ],
    'Pintu Masuk',
  );
  assert.equal(first?.id, '2');
});

test('extractIssueKeywordTags accurately identifies Indonesian themes without false substring hits', () => {
  const tags = extractIssueKeywordTags('Display daypack kosong dan AC di lantai atas mati, staf sangat ramah menyapa.');
  assert.ok(tags.includes('stok-display'));
  assert.ok(tags.includes('lighting-ambience'));
  assert.ok(tags.includes('pelayanan-staf'));
  assert.equal(tags.includes('price-signage'), false);

  const noAcHit = extractIssueKeywordTags('Tulisan harga jelas dan mudah dibaca.');
  assert.equal(noAcHit.includes('lighting-ambience'), false);
  assert.ok(noAcHit.includes('price-signage'));
});

test('buildEnrichedDataset deduplicates totalCuratedPhotos on shared ID Store + YYYY-MM-DD, sorts filenames naturally, and hides raw observer Nama', () => {
  const refRows = [
    {
      'Nama Store Asli': 'EIGER Rawamangun',
      'ID Store': 'EGR-028',
      'Nama Store Baku': 'EIGER Store Rawamangun - Jakarta',
      'Kota Baku': 'Jakarta',
      'Jenis Store': 'Store',
      'Status Pemetaan': 'Terpetakan',
    },
  ];

  // Two responses for EGR-028 on same date (8/23/2026) — one matches ID Kunjungan directly, one falls back to ID Store + YYYY-MM-DD
  const checkInRows: Record<string, string>[] = [
    {
      Nama: 'Rahasia Nama Satu',
      'Tanggal Kunjungan': '8/23/2026',
      'Jam Kunjungan': 'Siang (12.00–14.59)',
      'Nama Store - Kota': 'EIGER Rawamangun',
      'ID Store': 'EGR-028',
      'ID Kunjungan': 'visit-resp-a',
      'Pintu Masuk': 'Baik',
      Token: 'visit-resp-a',
    },
    {
      Nama: 'Rahasia Nama Dua',
      'Tanggal Kunjungan': '8/23/2026',
      'Jam Kunjungan': 'Siang (12.00–14.59)',
      'Nama Store - Kota': 'EIGER Rawamangun',
      'ID Store': 'EGR-028',
      'ID Kunjungan': 'visit-resp-b',
      'Pintu Masuk': 'Sangat Siap / Excellent',
      Token: 'visit-resp-b',
    },
  ];

  const drivePhotos = [
    {
      'ID Foto Baru': 'foto-10',
      'ID Kunjungan': 'visit-resp-b',
      'ID Store': 'EGR-028',
      'Tanggal Kunjungan': '23 Agustus 2026', // Indonesian full month name!
      'Siklus - Kunjungan': 'S1-K1',
      'Kategori Foto': 'Pintu Masuk',
      'Nama File': 'EGR-028_Pintu-Masuk_10.jpg',
      'URL Gambar': 'https://drive.google.com/thumbnail?id=10',
      'URL Foto': 'https://drive.google.com/file/d/10/view',
      'URL Folder': 'https://drive.google.com/drive/folders/f28',
    },
    {
      'ID Foto Baru': 'foto-2',
      'ID Kunjungan': 'visit-resp-b',
      'ID Store': 'EGR-028',
      'Tanggal Kunjungan': '23 Aug 2026', // English abbreviation!
      'Siklus - Kunjungan': 'S1-K1',
      'Kategori Foto': 'Pintu Masuk',
      'Nama File': 'EGR-028_Pintu-Masuk_2.jpg',
      'URL Gambar': 'https://drive.google.com/thumbnail?id=2',
      'URL Foto': 'https://drive.google.com/file/d/2/view',
      'URL Folder': 'https://drive.google.com/drive/folders/f28',
    },
  ];

  const result = buildEnrichedDataset(checkInRows, drivePhotos, [], refRows);
  assert.equal(result.visits.length, 2);

  // BOTH responses receive the 2 photos via ID Kunjungan / ID Store + YYYY-MM-DD fallback
  const vA = result.visits.find((v) => v.visitId === 'visit-resp-a')!;
  const vB = result.visits.find((v) => v.visitId === 'visit-resp-b')!;
  assert.equal(vA.photos.length, 2);
  assert.equal(vB.photos.length, 2);

  // Global curated photo count stays strictly deduplicated at 2 (NOT 4!)
  assert.equal(result.totalCuratedPhotos, 2);

  // Photos sorted ascending naturally (_2 before _10)
  assert.equal(vA.photos[0].namaFile, 'EGR-028_Pintu-Masuk_2.jpg');
  assert.equal(vA.photos[1].namaFile, 'EGR-028_Pintu-Masuk_10.jpg');

  // Observer privacy: raw Nama never appears in VisitRecord JSON or exported CSV
  const jsonDump = JSON.stringify(result.visits);
  assert.equal(jsonDump.includes('Rahasia Nama Satu'), false);
  assert.equal(jsonDump.includes('Rahasia Nama Dua'), false);
  assert.match(vA.observerCode, /^OBS-\d{2}$/);
  assert.notEqual(vA.observerCode, vB.observerCode);

  const csvOut = exportVisitsToCSV(result.visits);
  assert.equal(csvOut.includes('Rahasia Nama Satu'), false);
  assert.equal(csvOut.includes('Rahasia Nama Dua'), false);
  assert.equal(csvOut.includes('Observer'), false);
  assert.equal(csvOut.includes('2026-08-23'), true);
  assert.equal(getDeltaClassification(0), 'Stabil');
  assert.equal(getDeltaClassification(-3), 'Menurun');
});
