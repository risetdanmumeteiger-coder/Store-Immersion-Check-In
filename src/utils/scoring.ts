import {
  DeltaClassification,
  FieldPhoto,
  FilterState,
  IndicatorDefinition,
  IssueKeywordTheme,
  PillarKey,
  QueueBucket,
  ScoreBand,
  StoreDeltaRecord,
  StoreReferenceRow,
  StoreType,
  TimeOfDay,
  TrafficLevel,
  VisitRecord,
} from '../types/immersion';

export const IGNORED_CHECKIN_COLUMNS = [
  'Kolom Tidak Terpakai 1',
  'Kolom tidak terpakai 2',
  'Kolom tidak terpakai 3',
  'Kolom tidak terpakai 4',
];

export const IGNORED_DRIVE_PHOTO_COLUMNS = [
  'Sumber',
  'Nama File Asli',
  'URL Foto Asli',
  'Slot di Looker',
  'Link Slot Sebelumnya',
];

export const PRIMARY_PHOTO_CATEGORIES = ['Pintu Masuk', 'Lighting', 'Ambience'] as const;

export const MASTER_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1S7Ig3s--uEGDi_mijTRBBTh_6q5BsJ3w?usp=sharing';

export const STANDARD_PHOTO_CATEGORIES = [
  'Pintu Masuk',
  'Lighting',
  'Ambience',
  'Display Produk',
  'Kasir',
  'Fitting Room',
  'Toilet',
  'Window Display',
  'Banner',
  'Sirkulasi',
  'Kondisi Fisik',
  'Label Harga',
  'Mushola',
];

export const PILLAR_META: Record<PillarKey, { label: string; shortLabel: string; color: string; bgSoft: string }> = {
  readiness: {
    label: 'Readiness & Environment',
    shortLabel: 'Readiness',
    color: '#0F172A',
    bgSoft: '#F1F5F9',
  },
  cleanliness: {
    label: 'Kebersihan & Kerapian',
    shortLabel: 'Kebersihan',
    color: '#0284C7',
    bgSoft: '#E0F2FE',
  },
  display: {
    label: 'Visual Merchandising & Display',
    shortLabel: 'Display & VM',
    color: '#EA580C',
    bgSoft: '#FFEDD5',
  },
  service: {
    label: 'Stok & Pelayanan Staf',
    shortLabel: 'Stok & Staf',
    color: '#16A34A',
    bgSoft: '#DCFCE7',
  },
};

export const INDICATORS: IndicatorDefinition[] = [
  // Pillar 1: Readiness & Environment
  { key: 'pintuMasuk', label: 'Pintu Masuk', shortLabel: 'Pintu Masuk', pillar: 'readiness', pillarLabel: PILLAR_META.readiness.shortLabel, sourceColumn: 'Pintu Masuk' },
  { key: 'lighting', label: 'Lighting / Pencahayaan', shortLabel: 'Lighting', pillar: 'readiness', pillarLabel: PILLAR_META.readiness.shortLabel, sourceColumn: 'Lighting' },
  { key: 'ambience', label: 'Ambience / Suasana', shortLabel: 'Ambience', pillar: 'readiness', pillarLabel: PILLAR_META.readiness.shortLabel, sourceColumn: 'Ambience' },
  { key: 'kasir', label: 'Kesiapan Kasir', shortLabel: 'Kasir', pillar: 'readiness', pillarLabel: PILLAR_META.readiness.shortLabel, sourceColumn: 'Kasir' },

  // Pillar 2: Cleanliness & Tidiness
  { key: 'kebersihanUtama', label: 'Kebersihan Area Utama', shortLabel: 'Area Utama', pillar: 'cleanliness', pillarLabel: PILLAR_META.cleanliness.shortLabel, sourceColumn: 'Kebersihan Area Utama' },
  { key: 'kebersihanFitting', label: 'Kebersihan Fitting Room', shortLabel: 'Fitting Room', pillar: 'cleanliness', pillarLabel: PILLAR_META.cleanliness.shortLabel, sourceColumn: 'Kebersihan Fitting Room' },
  { key: 'kerapianKasir', label: 'Kerapian Area Kasir', shortLabel: 'Kerapian Kasir', pillar: 'cleanliness', pillarLabel: PILLAR_META.cleanliness.shortLabel, sourceColumn: 'Kerapian Area Kasir' },

  // Pillar 3: Visual Merchandising & Display
  { key: 'mudahPaham', label: 'Customer Mudah Paham Zona', shortLabel: 'Paham Zona', pillar: 'display', pillarLabel: PILLAR_META.display.shortLabel, sourceColumn: 'Customer mudah paham' },
  { key: 'displayRapi', label: 'Display Rapi & Akses Lega', shortLabel: 'Display & Akses', pillar: 'display', pillarLabel: PILLAR_META.display.shortLabel, sourceColumn: 'Display rapi & tidak menghalangi akses' },
  { key: 'priceTag', label: 'Price Tag Jelas & Konsisten', shortLabel: 'Price Tag', pillar: 'display', pillarLabel: PILLAR_META.display.shortLabel, sourceColumn: 'Price tag jelas & konsisten' },
  { key: 'rakSizeRun', label: 'Rak Size Run Tertata', shortLabel: 'Rak Size Run', pillar: 'display', pillarLabel: PILLAR_META.display.shortLabel, sourceColumn: 'Rak size run (Tertata & mudah cari size)' },

  // Pillar 4: Stock & Staff Service
  { key: 'stokDisplay', label: 'Ketersediaan Stock di Display', shortLabel: 'Stok Display', pillar: 'service', pillarLabel: PILLAR_META.service.shortLabel, sourceColumn: 'Ketersediaan Stock di Area Display' },
  { key: 'adaStaf', label: 'Ada Staf di Area Penjualan', shortLabel: 'Kehadiran Staf', pillar: 'service', pillarLabel: PILLAR_META.service.shortLabel, sourceColumn: 'Ada staf di area penjualan' },
  { key: 'stafProaktif', label: 'Staf Proaktif Menyapa', shortLabel: 'Staf Proaktif', pillar: 'service', pillarLabel: PILLAR_META.service.shortLabel, sourceColumn: 'Staf terlihat proaktif menyapa customer lain' },
];

export const ISSUE_KEYWORD_THEMES: IssueKeywordTheme[] = [
  {
    id: 'stok-display',
    label: 'Stok / Display Kosong',
    keywords: ['kosong', 'habis', 'stok', 'stock', 'size', 'ukuran'],
    color: '#DC2626',
  },
  {
    id: 'kebersihan-toilet',
    label: 'Kebersihan & Toilet / Fitting',
    keywords: ['kotor', 'debu', 'wc', 'toilet', 'bau', 'fitting', 'kaca', 'kecoa', 'sampah', 'noda'],
    color: '#0284C7',
  },
  {
    id: 'lighting-ambience',
    label: 'Lighting & Ambience / AC',
    keywords: ['lampu', 'gelap', 'mati', 'panas', 'ac', 'musik', 'kencang', 'berisik', 'pencahayaan', 'penerangan'],
    color: '#D97706',
  },
  {
    id: 'pelayanan-staf',
    label: 'Pelayanan & Staf',
    keywords: ['staf', 'staff', 'sapa', 'ramah', 'kasir', 'antre', 'antri', 'satpam', 'shopkeeper', 'karyawan', 'pelayanan'],
    color: '#16A34A',
  },
  {
    id: 'parkir-fasilitas',
    label: 'Parkir, Akses & Fasilitas',
    keywords: ['parkir', 'rusak', 'sempit', 'panggung', 'panjat', 'mushola', 'box', 'pintu', 'tangga', 'sobek', 'sound'],
    color: '#7C3AED',
  },
  {
    id: 'price-signage',
    label: 'Price Tag & Signage',
    keywords: ['harga', 'tag', 'label', 'banner', 'signage', 'tulisan', 'penunjuk'],
    color: '#EA580C',
  },
];

function isEmptyToken(val: string | undefined | null): boolean {
  if (!val) return true;
  const t = val.trim().toLowerCase();
  return t === '' || t === '-' || t === '—' || t === 'n/a' || t === 'na' || t.includes('tidak terlihat') || t.includes('tidak diakses');
}

/**
 * Pillar 1: Readiness & Environment
 * IMPORTANT: Check "tidak siap" / "buruk" BEFORE "sangat siap" / "siap"
 * because real sheet values include "Sangat Tidak Siap".
 */
export function scoreReadiness(raw: string | undefined | null): number | null {
  if (isEmptyToken(raw)) return null;
  const t = raw!.trim().toLowerCase();
  if (t.includes('tidak siap') || t.includes('buruk')) return 1;
  if (t.includes('kurang')) return 2;
  if (t.includes('cukup')) return 3;
  if (t.includes('sangat siap') || t.includes('excellent')) return 5;
  if (t.includes('siap') || t.includes('baik')) return 4;
  return null;
}

/**
 * Pillar 2: Cleanliness & Tidiness
 */
export function scoreCleanliness(raw: string | undefined | null): number | null {
  if (isEmptyToken(raw)) return null;
  const t = raw!.trim().toLowerCase();
  if (t.includes('kotor') || t.includes('berantakan') || t.includes('tidak rapi') || t.includes('tidak bersih')) return 1;
  if (t.includes('kurang')) return 2;
  if (t.includes('cukup')) return 3;
  if (t.includes('sangat bersih') || t.includes('sangat rapi') || t.includes('excellent')) return 5;
  if (t.includes('bersih') || t.includes('rapi')) return 4;
  return null;
}

/**
 * Pillar 3: Visual Merchandising & Display
 */
export function scoreDisplay(raw: string | undefined | null): number | null {
  if (isEmptyToken(raw)) return null;
  const t = raw!.trim().toLowerCase();
  if (t.includes('sangat tidak') || t.includes('buruk') || t.includes('berantakan') || t.includes('tidak baik') || t.includes('tidak tertata')) return 1;
  if (t.includes('kurang')) return 2;
  if (t.includes('cukup')) return 3;
  if (t.includes('sangat baik') || t.includes('sangat tertata') || t.includes('excellent')) return 5;
  if (t.includes('baik') || t.includes('tertata')) return 4;
  if (t.includes('tidak')) return 1;
  return null;
}

/**
 * Pillar 4: Numeric 1–5
 */
export function scoreNumeric(raw: string | undefined | null): number | null {
  if (isEmptyToken(raw)) return null;
  const n = parseFloat(raw!.trim().replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  if (n < 1 || n > 5) return Math.max(1, Math.min(5, n));
  return n;
}

export function scoreIndicator(pillar: PillarKey, raw: string | undefined | null): number | null {
  switch (pillar) {
    case 'readiness':
      return scoreReadiness(raw);
    case 'cleanliness':
      return scoreCleanliness(raw);
    case 'display':
      return scoreDisplay(raw);
    case 'service':
      return scoreNumeric(raw);
  }
}

export function getScoreBand(index: number | null): ScoreBand | null {
  if (index === null || !Number.isFinite(index)) return null;
  if (index >= 85) return 'Excellent';
  if (index >= 70) return 'Good / Stabil';
  return 'Priority Action';
}

export function getDeltaClassification(delta: number | null): DeltaClassification {
  if (delta === null || !Number.isFinite(delta)) return 'Stabil';
  if (delta > 2) return 'Membaik';
  if (delta < -2) return 'Menurun';
  return 'Stabil';
}

export function normalizeTraffic(raw: string | undefined | null): TrafficLevel {
  if (!raw) return 'Tidak Tercatat';
  const t = raw.trim().toLowerCase();
  if (t.startsWith('sepi') || t.includes('lengang')) return 'Sepi';
  if (t.startsWith('ramai') || t.includes('padat') || t.includes('penuh')) return 'Ramai';
  if (t.startsWith('normal') || t.includes('datang-pergi')) return 'Normal';
  return 'Tidak Tercatat';
}

export function normalizeTimeOfDay(raw: string | undefined | null): TimeOfDay {
  if (!raw) return 'Tidak Tercatat';
  const t = raw.trim().toLowerCase();
  if (t.startsWith('pagi') || t.includes('09.00')) return 'Pagi';
  if (t.startsWith('siang') || t.includes('12.00')) return 'Siang';
  if (t.startsWith('sore') || t.includes('15.00')) return 'Sore';
  if (t.startsWith('malam') || t.includes('18.00')) return 'Malam';
  return 'Tidak Tercatat';
}

export function normalizeQueueBucket(raw: string | undefined | null): QueueBucket {
  if (isEmptyToken(raw)) return 'Tidak Tercatat';
  const t = raw!.trim().toLowerCase();
  if (t.includes('tidak antre') || t === '0' || t.includes('< 1') || t.includes('(0)')) return '< 1 menit';
  if (t.includes('1–2') || t.includes('1-2') || t === '1' || t === '2') return '1–2 menit';
  if (t.includes('3–5') || t.includes('3-5') || t === '3' || t === '4' || t === '5') return '3–5 menit';
  if (t.includes('>') || t.includes('lebih dari 5') || t.includes('6') || t.includes('10')) return '> 5 menit';
  const num = parseFloat(t);
  if (Number.isFinite(num)) {
    if (num < 1) return '< 1 menit';
    if (num <= 2) return '1–2 menit';
    if (num <= 5) return '3–5 menit';
    return '> 5 menit';
  }
  return 'Tidak Tercatat';
}

const MONTH_MAP: Record<string, number> = {
  // Abbreviations (EN & ID)
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4, mei: 4,
  jun: 5,
  jul: 6,
  aug: 7, agu: 7, agt: 7,
  sep: 8, sept: 8,
  oct: 9, okt: 9,
  nov: 10, nop: 10,
  dec: 11, des: 11,
  // Full month names (EN & ID)
  january: 0, januari: 0,
  february: 1, februari: 1,
  march: 2, maret: 2,
  april: 3,
  june: 5, juni: 5,
  july: 6, juli: 6,
  august: 7, agustus: 7,
  september: 8,
  october: 9, oktober: 9,
  november: 10,
  december: 11, desember: 11,
};

const ID_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/**
 * Natural ascending filename comparator (e.g., _1, _2, _10 instead of _1, _10, _2).
 */
export function naturalCompareFileName(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * Return the first photo in natural ascending filename order for a given category.
 */
export function getFirstPhotoByCategory(photos: FieldPhoto[], category: string): FieldPhoto | null {
  const matches = photos
    .filter((p) => p.kategoriFoto.trim().toLowerCase() === category.trim().toLowerCase())
    .sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
  return matches[0] ?? null;
}

/**
 * Parse flexible date strings from Google Sheets and normalize to YYYY-MM-DD:
 * - M/D/YYYY (e.g. "4/21/2026")
 * - DD MMM YYYY / DD MMMM YYYY (EN & ID, e.g. "21 Apr 2026", "09 Oct 2026", "23 Agustus 2026")
 * - YYYY-MM-DD (ISO)
 */
export function parseFlexibleDate(raw: string | undefined | null): { iso: string; display: string; timestamp: number } {
  if (!raw || !raw.trim()) {
    return { iso: '', display: 'Tidak Tercatat', timestamp: 0 };
  }
  const s = raw.trim();

  // M/D/YYYY or M/D/YYYY HH:mm:ss
  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const m = parseInt(slashMatch[1], 10);
    const d = parseInt(slashMatch[2], 10);
    const y = parseInt(slashMatch[3], 10);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return {
      iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      display: `${d} ${ID_MONTHS[m - 1] ?? ''} ${y}`,
      timestamp: dt.getTime(),
    };
  }

  // DD MMM YYYY or DD MMMM YYYY (EN & ID)
  const textMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (textMatch) {
    const d = parseInt(textMatch[1], 10);
    const fullKey = textMatch[2].toLowerCase();
    const shortKey = fullKey.slice(0, 3);
    const mIdx = MONTH_MAP[fullKey] ?? MONTH_MAP[shortKey];
    if (mIdx !== undefined) {
      const y = parseInt(textMatch[3], 10);
      const dt = new Date(Date.UTC(y, mIdx, d));
      return {
        iso: `${y}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        display: `${d} ${ID_MONTHS[mIdx]} ${y}`,
        timestamp: dt.getTime(),
      };
    }
  }

  // ISO YYYY-MM-DD
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return {
      iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      display: `${d} ${ID_MONTHS[m - 1] ?? ''} ${y}`,
      timestamp: dt.getTime(),
    };
  }

  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    return {
      iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      display: `${d} ${ID_MONTHS[m - 1] ?? ''} ${y}`,
      timestamp: dt.getTime(),
    };
  }

  return { iso: '', display: s, timestamp: 0 };
}

export function extractIssueKeywordTags(text: string | undefined | null): string[] {
  if (!text || !text.trim()) return [];
  const lower = text.toLowerCase();
  const matched: string[] = [];

  for (const theme of ISSUE_KEYWORD_THEMES) {
    const hit = theme.keywords.some((kw) => {
      // Use word boundary for short tokens like "ac", "wc", "tag" so they don't match substrings
      if (kw.length <= 3) {
        return new RegExp(`\\b${kw}\\b`, 'i').test(lower);
      }
      return lower.includes(kw);
    });
    if (hit) matched.push(theme.id);
  }
  return matched;
}

export function parsePercentage(raw: string | undefined | null): number | null {
  if (isEmptyToken(raw)) return null;
  const cleaned = raw!.replace('%', '').replace(',', '.').trim();
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}

export function stableHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `auto-${Math.abs(hash).toString(36)}`;
}

export function average(values: (number | null | undefined)[]): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

export function round1(val: number | null | undefined): number | null {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  return Math.round(val * 10) / 10;
}

export function formatScore(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'N/A';
  return val.toFixed(digits);
}

export function formatDelta(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}`;
}

export function normalizeStoreType(raw: string | undefined | null): StoreType {
  if (!raw) return 'Belum Dipetakan';
  const t = raw.trim().toLowerCase();
  if (t.includes('flagship')) return 'Flagship';
  if (t.includes('store')) return 'Store';
  return 'Belum Dipetakan';
}

export function extractCycleOrder(label: string): number {
  const kMatch = label.match(/K(\d+)/i);
  if (kMatch) return parseInt(kMatch[1], 10);
  return 1;
}

export function extractRawTypeformPhotos(row: Record<string, string>, visitId: string): FieldPhoto[] {
  const photoCols = [
    { col: 'Upload Foto Bukti lapangan 1', label: 'Bukti Lapangan 1' },
    { col: 'Upload Foto Bukti lapangan 2', label: 'Bukti Lapangan 2' },
    { col: 'Upload Foto Bukti lapangan', label: 'Bukti Lapangan Display' },
    { col: 'Upload Foto Bukti lapangan 3', label: 'Bukti Lapangan 3' },
    { col: 'Upload Foto Bukti lapangan 4', label: 'Bukti Lapangan 4' },
  ];

  const photos: FieldPhoto[] = [];
  const seenUrls = new Set<string>();

  for (const { col, label } of photoCols) {
    const raw = (row[col] || '').trim();
    if (!raw || raw === '-') continue;
    // Handle comma/space separated URLs if any
    const parts = raw.split(/[\n,]+/).map((p) => p.trim()).filter((p) => /^https?:\/\//i.test(p));
    parts.forEach((url, idx) => {
      if (seenUrls.has(url)) return;
      seenUrls.add(url);
      photos.push({
        id: `${visitId}-raw-${photos.length + 1}`,
        visitId,
        kategoriFoto: 'Bukti Lapangan',
        namaFile: `${label}${parts.length > 1 ? ` (${idx + 1})` : ''}`,
        keteranganFoto: 'Foto langsung dari submission Typeform (belum dikurasi tim riset).',
        urlGambar: url,
        urlFoto: url,
        urlFolder: MASTER_DRIVE_FOLDER_URL,
        tier: 'Raw Typeform (Belum Dikurasi)',
        statusKurasi: 'Menunggu kurasi',
        catatanVerifikasi: '',
        siklusKunjungan: '',
      });
    });
  }
  return photos;
}

export function buildEnrichedDataset(
  checkInRows: Record<string, string>[],
  drivePhotoRows: Record<string, string>[],
  catalogPhotoRows: Record<string, string>[],
  referenceRows: Record<string, string>[],
): {
  visits: VisitRecord[];
  storeDeltas: StoreDeltaRecord[];
  storeReferences: StoreReferenceRow[];
  totalCuratedPhotos: number;
  totalCatalogFallbackPhotos: number;
} {
  // 1. Build Store Reference Map (case-insensitive trimmed Nama Store Asli)
  const storeReferences: StoreReferenceRow[] = referenceRows.map((r) => ({
    namaStoreAsli: r['Nama Store Asli'] || '',
    idStore: r['ID Store'] || '',
    namaStoreBaku: r['Nama Store Baku'] || '',
    kotaBaku: r['Kota Baku'] || '',
    jenisStore: normalizeStoreType(r['Jenis Store']),
    statusPemetaan: r['Status Pemetaan'] || '',
  }));

  const refByRawName = new Map<string, StoreReferenceRow>();
  const refByIdStore = new Map<string, StoreReferenceRow>();
  for (const ref of storeReferences) {
    if (ref.namaStoreAsli) refByRawName.set(ref.namaStoreAsli.trim().toLowerCase(), ref);
    if (ref.idStore && !refByIdStore.has(ref.idStore.trim().toUpperCase())) {
      refByIdStore.set(ref.idStore.trim().toUpperCase(), ref);
    }
  }

  // 2. Group Tier 1 photos (Foto Drive Terbaru) by ID Kunjungan AND by ID Store + YYYY-MM-DD
  //    Count global curated photos strictly by unique ID Foto Baru.
  //    Never read or retain internal columns N:R (Sumber, Nama File Asli, URL Foto Asli, Slot di Looker, Link Slot Sebelumnya).
  const tier1ByVisit = new Map<string, FieldPhoto[]>();
  const tier1ByStoreDate = new Map<string, FieldPhoto[]>();
  const cycleByVisit = new Map<string, string>();
  const cycleByStoreDate = new Map<string, string>();
  const folderByVisit = new Map<string, string>();
  const folderByStoreDate = new Map<string, string>();
  const uniqueCuratedPhotoIds = new Set<string>();

  for (const r of drivePhotoRows) {
    const visitId = (r['ID Kunjungan'] || '').trim();
    const idStore = (r['ID Store'] || '').trim().toUpperCase();
    const parsedPhotoDate = parseFlexibleDate(r['Tanggal Kunjungan']);
    const storeDateKey = idStore && parsedPhotoDate.iso ? `${idStore}|${parsedPhotoDate.iso}` : '';

    const urlGambar = (r['URL Gambar'] || '').trim();
    const urlFoto = (r['URL Foto'] || urlGambar).trim();
    if (!urlGambar && !urlFoto) continue;
    const urlFolder = (r['URL Folder'] || '').trim();
    const siklus = (r['Siklus - Kunjungan'] || '').trim();
    const photoId = (r['ID Foto Baru'] || '').trim();

    if (photoId) {
      uniqueCuratedPhotoIds.add(photoId);
    } else {
      uniqueCuratedPhotoIds.add(urlGambar || urlFoto);
    }

    const photoObj: FieldPhoto = {
      id: photoId || `${visitId || storeDateKey}-d-${uniqueCuratedPhotoIds.size}`,
      visitId: visitId || storeDateKey,
      kategoriFoto: (r['Kategori Foto'] || 'Lainnya').trim(),
      namaFile: (r['Nama File'] || 'Foto Drive').trim(),
      keteranganFoto: (r['Keterangan Foto'] || '').trim(),
      urlGambar: urlGambar || urlFoto,
      urlFoto: urlFoto || urlGambar,
      urlFolder: urlFolder || MASTER_DRIVE_FOLDER_URL,
      tier: 'Drive Terkurasi',
      statusKurasi: 'Google Drive Terkurasi',
      catatanVerifikasi: '',
      siklusKunjungan: siklus,
    };

    if (visitId) {
      if (siklus && !cycleByVisit.has(visitId)) cycleByVisit.set(visitId, siklus);
      if (urlFolder && !folderByVisit.has(visitId)) folderByVisit.set(visitId, urlFolder);
      const list = tier1ByVisit.get(visitId) ?? [];
      if (!list.some((p) => p.id === photoObj.id)) {
        list.push(photoObj);
        tier1ByVisit.set(visitId, list);
      }
    }

    if (storeDateKey) {
      if (siklus && !cycleByStoreDate.has(storeDateKey)) cycleByStoreDate.set(storeDateKey, siklus);
      if (urlFolder && !folderByStoreDate.has(storeDateKey)) folderByStoreDate.set(storeDateKey, urlFolder);
      const list = tier1ByStoreDate.get(storeDateKey) ?? [];
      if (!list.some((p) => p.id === photoObj.id)) {
        list.push(photoObj);
        tier1ByStoreDate.set(storeDateKey, list);
      }
    }
  }

  const totalCuratedPhotos = uniqueCuratedPhotoIds.size;

  // Sort every photo list naturally ascending by Nama File
  for (const list of tier1ByVisit.values()) {
    list.sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
  }
  for (const list of tier1ByStoreDate.values()) {
    list.sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
  }

  // 3. Group Tier 2 fallback photos (Dokumentasi Foto where Tampilkan Galeri = TRUE)
  const tier2ByVisit = new Map<string, FieldPhoto[]>();
  const uniqueFallbackIds = new Set<string>();
  for (const r of catalogPhotoRows) {
    const show = (r['Tampilkan Galeri'] || '').trim().toUpperCase();
    if (show !== 'TRUE') continue;
    const visitId = (r['ID Kunjungan'] || '').trim();
    if (!visitId) continue;
    const urlGambar = (r['URL Gambar'] || '').trim();
    const urlFoto = (r['URL Foto Asli'] || urlGambar).trim();
    if (!urlGambar && !urlFoto) continue;

    const list = tier2ByVisit.get(visitId) ?? [];
    const id = (r['ID Foto'] || `${visitId}-c-${list.length + 1}`).trim();
    // Deduplicate by ID or URL
    if (list.some((p) => p.id === id || (urlGambar && p.urlGambar === urlGambar))) continue;

    list.push({
      id,
      visitId,
      kategoriFoto: (r['Kategori Foto'] || 'Lainnya').trim(),
      namaFile: (r['Nama File'] || 'Dokumentasi').trim(),
      keteranganFoto: (r['Keterangan Foto'] || '').trim(),
      urlGambar: urlGambar || urlFoto,
      urlFoto: urlFoto || urlGambar,
      urlFolder: folderByVisit.get(visitId) || MASTER_DRIVE_FOLDER_URL,
      tier: 'Katalog Fallback',
      statusKurasi: (r['Status Kurasi'] || 'Terkurasi').trim(),
      catatanVerifikasi: (r['Catatan Verifikasi'] || '').trim(),
      siklusKunjungan: '',
    });
    tier2ByVisit.set(visitId, list);
    uniqueFallbackIds.add(id || urlGambar || urlFoto);
  }

  const totalCatalogFallbackPhotos = uniqueFallbackIds.size;
  for (const list of tier2ByVisit.values()) {
    list.sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
  }

  // Deterministic anonymization map for observer Nama -> OBS-01, OBS-02, ...
  // Raw Nama is NEVER stored in VisitRecord or returned to UI/CSV.
  const observerCodeMap = new Map<string, string>();
  const getAnonymousObserverCode = (rawName: string): string => {
    const key = rawName.trim().toLowerCase() || '__unknown__';
    const existing = observerCodeMap.get(key);
    if (existing) return existing;
    const code = `OBS-${String(observerCodeMap.size + 1).padStart(2, '0')}`;
    observerCodeMap.set(key, code);
    return code;
  };

  // 4. Normalize each Check-In row into VisitRecord
  const visits: VisitRecord[] = checkInRows.map((row) => {
    const rawObserverName = (row['Nama'] || '').trim();
    const observerCode = getAnonymousObserverCode(rawObserverName);
    const tanggalRaw = (row['Tanggal Kunjungan'] || '').trim();
    const parsedDate = parseFlexibleDate(tanggalRaw);
    const submittedAtRaw = (row['Submitted At'] || '').trim();
    const namaStoreRaw = (row['Nama Store - Kota'] || '').trim() || 'Store Tidak Tercatat';
    const token = (row['Token'] || '').trim();

    const visitId =
      (row['ID Kunjungan'] || '').trim() ||
      token ||
      stableHash(`${observerCode}|${tanggalRaw}|${namaStoreRaw}|${submittedAtRaw}`);

    // Store standardization with dynamic fallback
    let idStore = (row['ID Store'] || '').trim();
    let namaStoreBaku = (row['Nama Store Baku'] || '').trim();
    let kotaBaku = (row['Kota Baku'] || '').trim();
    let jenisStore: StoreType = 'Belum Dipetakan';
    let isUnmapped = false;
    let statusPemetaanStore = (row['Status Pemetaan Store'] || '').trim();

    const refByName = refByRawName.get(namaStoreRaw.toLowerCase());
    const refById = idStore ? refByIdStore.get(idStore.toUpperCase()) : undefined;
    const matchedRef = refById ?? refByName;

    if (matchedRef) {
      if (!idStore) idStore = matchedRef.idStore;
      if (!namaStoreBaku) namaStoreBaku = matchedRef.namaStoreBaku;
      if (!kotaBaku) kotaBaku = matchedRef.kotaBaku;
      jenisStore = matchedRef.jenisStore;
      if (!statusPemetaanStore) statusPemetaanStore = matchedRef.statusPemetaan || 'Terpetakan';
    } else if (!idStore || !namaStoreBaku) {
      isUnmapped = true;
      idStore = idStore || `NEW-${stableHash(namaStoreRaw).toUpperCase().slice(0, 7)}`;
      namaStoreBaku = namaStoreBaku || namaStoreRaw;
      kotaBaku = kotaBaku || 'Belum Dipetakan';
      jenisStore = 'Belum Dipetakan';
      statusPemetaanStore = 'New / Pending Mapping';
    }

    // Score all 14 indicators
    const rawIndicators: Record<string, string> = {};
    const scores: Record<string, number | null> = {};
    let hasLowIndicator = false;

    for (const ind of INDICATORS) {
      const rawVal = (row[ind.sourceColumn] || '').trim();
      rawIndicators[ind.key] = rawVal;
      const sc = scoreIndicator(ind.pillar, rawVal);
      scores[ind.key] = sc;
      if (sc !== null && sc <= 2) hasLowIndicator = true;
    }

    const pillarKeys: PillarKey[] = ['readiness', 'cleanliness', 'display', 'service'];
    const pillarScores: Record<PillarKey, number | null> = {
      readiness: null,
      cleanliness: null,
      display: null,
      service: null,
    };

    for (const pk of pillarKeys) {
      const vals = INDICATORS.filter((i) => i.pillar === pk).map((i) => scores[i.key]);
      const avg5 = average(vals);
      pillarScores[pk] = avg5 !== null ? round1((avg5 / 5) * 100) : null;
    }

    const overallIndex = round1(average(pillarKeys.map((pk) => pillarScores[pk])));
    const scoreBand = getScoreBand(overallIndex);

    // 3-tier photo resolution (match by ID Kunjungan OR fallback ID Store + normalized YYYY-MM-DD)
    const storeDateKey = idStore && parsedDate.iso ? `${idStore.toUpperCase()}|${parsedDate.iso}` : '';
    const tier1Direct = tier1ByVisit.get(visitId) ?? [];
    const tier1ByDate = storeDateKey ? (tier1ByStoreDate.get(storeDateKey) ?? []) : [];
    const tier1 = tier1Direct.length > 0 ? tier1Direct : tier1ByDate;
    const tier2 = tier2ByVisit.get(visitId) ?? [];
    let photos: FieldPhoto[] = [];
    let photoSourceTier: VisitRecord['photoSourceTier'] = 'Belum Ada Foto';

    if (tier1.length > 0) {
      photos = [...tier1].sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
      photoSourceTier = 'Drive Terkurasi';
    } else if (tier2.length > 0) {
      photos = [...tier2].sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
      photoSourceTier = 'Katalog Fallback';
    } else {
      const tier3 = extractRawTypeformPhotos(row, visitId);
      if (tier3.length > 0) {
        photos = [...tier3].sort((a, b) => naturalCompareFileName(a.namaFile, b.namaFile));
        photoSourceTier = 'Raw Typeform (Belum Dikurasi)';
      }
    }

    // Categories available vs missing
    const sheetKategoriTersedia = (row['Kategori Tersedia'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const derivedCategories = Array.from(
      new Set(
        photos
          .map((p) => p.kategoriFoto)
          .filter((c) => c && c !== 'Bukti Lapangan'),
      ),
    );
    const kategoriTersedia = derivedCategories.length > 0 ? derivedCategories : sheetKategoriTersedia;

    const sheetBelum = (row['Kategori Belum Terdokumentasi'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const kategoriBelumTerdokumentasi =
      sheetBelum.length > 0 && row['Kategori Belum Terdokumentasi']
        ? sheetBelum
        : STANDARD_PHOTO_CATEGORIES.filter(
            (cat) => !kategoriTersedia.some((t) => t.toLowerCase() === cat.toLowerCase()),
          );

    const sheetJumlahFoto = parseInt(row['Jumlah Foto Galeri'] || '', 10);
    const jumlahFotoGaleri = Number.isFinite(sheetJumlahFoto) && tier1.length === 0 && tier2.length === 0
      ? sheetJumlahFoto
      : photos.length;

    const sheetKelengkapan = parsePercentage(row['Kelengkapan Foto Utama Galeri']);
    const kelengkapanFotoPct =
      sheetKelengkapan !== null
        ? sheetKelengkapan
        : tier1.length > 0 || tier2.length > 0
          ? round1((kategoriTersedia.length / STANDARD_PHOTO_CATEGORIES.length) * 100)
          : 0;

    const insightKunci = (row['Insight Kunci (1–2)'] || '').trim();
    const keywordTags = extractIssueKeywordTags(insightKunci);

    const trafficRaw = (row['Kondisi Traffic saat Kunjungan'] || row['Kondisi Traffic saat Kunjungan '] || '').trim();

    return {
      visitId,
      token,
      observerCode,
      tanggalRaw,
      tanggalIso: parsedDate.iso,
      tanggalDisplay: parsedDate.display,
      tanggalTimestamp: parsedDate.timestamp,
      submittedAtRaw,
      jamRaw: (row['Jam Kunjungan'] || '').trim(),
      jamKunjungan: normalizeTimeOfDay(row['Jam Kunjungan']),
      namaStoreRaw,
      idStore,
      namaStoreBaku,
      kotaBaku,
      jenisStore,
      isUnmapped,
      statusPemetaanStore,
      trafficRaw,
      trafficLevel: normalizeTraffic(trafficRaw),
      antreRaw: (row['Estimasi antre kasir (menit)'] || '').trim(),
      queueBucket: normalizeQueueBucket(row['Estimasi antre kasir (menit)']),
      insightKunci,
      keywordTags,
      siklusKunjungan: cycleByVisit.get(visitId) || (storeDateKey ? cycleByStoreDate.get(storeDateKey) || '' : ''),
      siklusOrder: 1,
      visitSeqLabel: 'Kunjungan 1',
      isLatestForStore: false,
      rawIndicators,
      scores,
      pillarScores,
      overallIndex,
      scoreBand,
      hasLowIndicator,
      photos,
      photoSourceTier,
      driveFolderUrl:
        folderByVisit.get(visitId) ||
        (storeDateKey ? folderByStoreDate.get(storeDateKey) : undefined) ||
        MASTER_DRIVE_FOLDER_URL,
      statusDokumentasi:
        (row['Status Dokumentasi'] || '').trim() ||
        (photoSourceTier === 'Raw Typeform (Belum Dikurasi)' ? 'Raw Typeform (Pending Kurasi)' : photos.length > 0 ? 'Tersedia' : 'Belum Ada Foto'),
      jumlahFotoGaleri,
      kelengkapanFotoPct,
      kategoriTersedia,
      kategoriBelumTerdokumentasi,
    };
  });

  // 5. Sort visits chronologically per store & auto-assign K1/K2 if missing from Foto Drive Terbaru
  const byStore = new Map<string, VisitRecord[]>();
  for (const v of visits) {
    const key = v.idStore || v.namaStoreBaku.toLowerCase();
    const list = byStore.get(key) ?? [];
    list.push(v);
    byStore.set(key, list);
  }

  const storeDeltas: StoreDeltaRecord[] = [];

  for (const [, storeVisits] of byStore.entries()) {
    storeVisits.sort((a, b) => {
      if (a.tanggalTimestamp !== b.tanggalTimestamp) return a.tanggalTimestamp - b.tanggalTimestamp;
      return a.submittedAtRaw.localeCompare(b.submittedAtRaw);
    });

    storeVisits.forEach((v, idx) => {
      if (!v.siklusKunjungan) {
        v.siklusKunjungan = `K${idx + 1} (Auto)`;
      }
      const order = idx + 1;
      v.siklusOrder = order;
      if (order === 1) v.visitSeqLabel = 'Kunjungan 1';
      else if (order === 2) v.visitSeqLabel = 'Kunjungan 2';
      else v.visitSeqLabel = 'Kunjungan 3+';
      v.isLatestForStore = idx === storeVisits.length - 1;
    });

    if (storeVisits.length >= 2) {
      const previousVisit = storeVisits[storeVisits.length - 2];
      const latestVisit = storeVisits[storeVisits.length - 1];
      const deltaTotal =
        latestVisit.overallIndex !== null && previousVisit.overallIndex !== null
          ? round1(latestVisit.overallIndex - previousVisit.overallIndex)
          : null;

      const deltaPillars: Record<PillarKey, number | null> = {
        readiness:
          latestVisit.pillarScores.readiness !== null && previousVisit.pillarScores.readiness !== null
            ? round1(latestVisit.pillarScores.readiness - previousVisit.pillarScores.readiness)
            : null,
        cleanliness:
          latestVisit.pillarScores.cleanliness !== null && previousVisit.pillarScores.cleanliness !== null
            ? round1(latestVisit.pillarScores.cleanliness - previousVisit.pillarScores.cleanliness)
            : null,
        display:
          latestVisit.pillarScores.display !== null && previousVisit.pillarScores.display !== null
            ? round1(latestVisit.pillarScores.display - previousVisit.pillarScores.display)
            : null,
        service:
          latestVisit.pillarScores.service !== null && previousVisit.pillarScores.service !== null
            ? round1(latestVisit.pillarScores.service - previousVisit.pillarScores.service)
            : null,
      };

      storeDeltas.push({
        idStore: latestVisit.idStore,
        namaStoreBaku: latestVisit.namaStoreBaku,
        kotaBaku: latestVisit.kotaBaku,
        jenisStore: latestVisit.jenisStore,
        visitsCount: storeVisits.length,
        allVisits: [...storeVisits],
        previousVisit,
        latestVisit,
        deltaTotal,
        deltaPillars,
        classification: getDeltaClassification(deltaTotal),
      });
    }
  }

  // Sort store deltas largest improvement to largest decline
  storeDeltas.sort((a, b) => (b.deltaTotal ?? -999) - (a.deltaTotal ?? -999));

  // Sort visits newest first by default for tables/feeds
  visits.sort((a, b) => {
    if (b.tanggalTimestamp !== a.tanggalTimestamp) return b.tanggalTimestamp - a.tanggalTimestamp;
    return b.submittedAtRaw.localeCompare(a.submittedAtRaw);
  });

  return {
    visits,
    storeDeltas,
    storeReferences,
    totalCuratedPhotos,
    totalCatalogFallbackPhotos,
  };
}

export function applyFilters(visits: VisitRecord[], filters: FilterState): VisitRecord[] {
  return visits.filter((v) => {
    if (filters.cities.length > 0 && !filters.cities.includes(v.kotaBaku)) return false;
    if (filters.storeTypes.length > 0 && !filters.storeTypes.includes(v.jenisStore)) return false;
    if (filters.storeId && v.idStore !== filters.storeId) return false;
    if (filters.cycleMode === 'k1' && v.visitSeqLabel !== 'Kunjungan 1') return false;
    if (filters.cycleMode === 'k2' && v.visitSeqLabel !== 'Kunjungan 2' && v.visitSeqLabel !== 'Kunjungan 3+') return false;
    if (filters.cycleMode === 'latest' && !v.isLatestForStore) return false;
    if (filters.traffic.length > 0 && !filters.traffic.includes(v.trafficLevel)) return false;
    if (filters.timeOfDay.length > 0 && !filters.timeOfDay.includes(v.jamKunjungan)) return false;
    if (filters.dateStart && v.tanggalIso && v.tanggalIso < filters.dateStart) return false;
    if (filters.dateEnd && v.tanggalIso && v.tanggalIso > filters.dateEnd) return false;
    return true;
  });
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.cities.length > 0) count++;
  if (filters.storeTypes.length > 0) count++;
  if (filters.storeId) count++;
  if (filters.cycleMode !== 'all') count++;
  if (filters.traffic.length > 0) count++;
  if (filters.timeOfDay.length > 0) count++;
  if (filters.dateStart || filters.dateEnd) count++;
  return count;
}

export function exportVisitsToCSV(visits: VisitRecord[]): string {
  const headers = [
    'ID Kunjungan',
    'ID Store',
    'Nama Store Baku',
    'Kota Baku',
    'Jenis Store',
    'Siklus - Kunjungan',
    'Tanggal Kunjungan',
    'Jam Kunjungan',
    'Traffic',
    'Estimasi Antre',
    'Overall Index (0-100)',
    'Score Band',
    'Pillar Readiness',
    'Pillar Kebersihan',
    'Pillar Display & VM',
    'Pillar Stok & Staf',
    'Jumlah Foto',
    'Sumber Foto',
    'Kelengkapan Foto (%)',
    'Insight Kunci',
  ];

  const escapeCell = (val: string | number | null | undefined): string => {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [headers.join(',')];
  for (const v of visits) {
    lines.push(
      [
        v.visitId,
        v.idStore,
        v.namaStoreBaku,
        v.kotaBaku,
        v.jenisStore,
        v.siklusKunjungan,
        v.tanggalIso || v.tanggalDisplay,
        v.jamKunjungan,
        v.trafficLevel,
        v.queueBucket,
        v.overallIndex ?? '',
        v.scoreBand ?? '',
        v.pillarScores.readiness ?? '',
        v.pillarScores.cleanliness ?? '',
        v.pillarScores.display ?? '',
        v.pillarScores.service ?? '',
        v.jumlahFotoGaleri,
        v.photoSourceTier,
        v.kelengkapanFotoPct ?? '',
        v.insightKunci,
      ]
        .map(escapeCell)
        .join(','),
    );
  }
  return lines.join('\r\n');
}
