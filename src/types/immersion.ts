export type StoreType = 'Flagship' | 'Store' | 'Belum Dipetakan';
export type TrafficLevel = 'Sepi' | 'Normal' | 'Ramai' | 'Tidak Tercatat';
export type TimeOfDay = 'Pagi' | 'Siang' | 'Sore' | 'Malam' | 'Tidak Tercatat';
export type QueueBucket = '< 1 menit' | '1–2 menit' | '3–5 menit' | '> 5 menit' | 'Tidak Tercatat';
export type ScoreBand = 'Excellent' | 'Good / Stabil' | 'Priority Action';
export type DeltaClassification = 'Membaik' | 'Stabil' | 'Menurun';
export type PhotoTier = 'Drive Terkurasi' | 'Katalog Fallback' | 'Raw Typeform (Belum Dikurasi)';

export type TabId = 'overview' | 'store-insights' | 'qa';

export type PillarKey = 'readiness' | 'cleanliness' | 'display' | 'service';

export interface IndicatorDefinition {
  key: string;
  label: string;
  shortLabel: string;
  pillar: PillarKey;
  pillarLabel: string;
  sourceColumn: string;
}

export interface StoreReferenceRow {
  namaStoreAsli: string;
  idStore: string;
  namaStoreBaku: string;
  kotaBaku: string;
  jenisStore: StoreType;
  statusPemetaan: string;
}

export interface FieldPhoto {
  id: string;
  visitId: string;
  kategoriFoto: string;
  namaFile: string;
  keteranganFoto: string;
  urlGambar: string;
  urlFoto: string;
  urlFolder: string;
  tier: PhotoTier;
  statusKurasi: string;
  catatanVerifikasi: string;
  siklusKunjungan: string;
}

export interface VisitRecord {
  visitId: string;
  token: string;
  observerCode: string; // Anonymized code (e.g., OBS-01) — raw Nama never exposed
  tanggalRaw: string;
  tanggalIso: string; // YYYY-MM-DD for sorting/filtering
  tanggalDisplay: string; // e.g., 21 Apr 2026
  tanggalTimestamp: number;
  submittedAtRaw: string;
  jamRaw: string;
  jamKunjungan: TimeOfDay;
  namaStoreRaw: string;
  idStore: string;
  namaStoreBaku: string;
  kotaBaku: string;
  jenisStore: StoreType;
  isUnmapped: boolean;
  statusPemetaanStore: string;
  trafficRaw: string;
  trafficLevel: TrafficLevel;
  antreRaw: string;
  queueBucket: QueueBucket;
  insightKunci: string;
  keywordTags: string[];
  siklusKunjungan: string; // e.g., S1-K1, S1-K2, S2-K1, K1 (Auto)
  siklusOrder: number; // 1 for K1, 2 for K2, etc.
  visitSeqLabel: 'Kunjungan 1' | 'Kunjungan 2' | 'Kunjungan 3+';
  isLatestForStore: boolean;

  // Raw indicator strings
  rawIndicators: Record<string, string>;
  // Normalized 1–5 scores (null = N/A excluded from avg)
  scores: Record<string, number | null>;
  // Pillar scores (0–100, null if all indicators null)
  pillarScores: Record<PillarKey, number | null>;
  // Overall Store Immersion Index (0–100)
  overallIndex: number | null;
  scoreBand: ScoreBand | null;
  hasLowIndicator: boolean; // any indicator <= 2

  // Documentation & Photo resolution
  photos: FieldPhoto[];
  photoSourceTier: PhotoTier | 'Belum Ada Foto';
  driveFolderUrl: string;
  statusDokumentasi: string;
  jumlahFotoGaleri: number;
  kelengkapanFotoPct: number | null; // 0-100
  kategoriTersedia: string[];
  kategoriBelumTerdokumentasi: string[];
}

export interface StoreDeltaRecord {
  idStore: string;
  namaStoreBaku: string;
  kotaBaku: string;
  jenisStore: StoreType;
  visitsCount: number;
  allVisits: VisitRecord[];
  previousVisit: VisitRecord;
  latestVisit: VisitRecord;
  deltaTotal: number | null;
  deltaPillars: Record<PillarKey, number | null>;
  classification: DeltaClassification;
}

export interface FilterState {
  cities: string[];
  storeTypes: StoreType[];
  storeId: string; // empty = all
  cycleMode: 'all' | 'k1' | 'k2' | 'latest';
  traffic: TrafficLevel[];
  timeOfDay: TimeOfDay[];
  dateStart: string;
  dateEnd: string;
}

export interface IssueKeywordTheme {
  id: string;
  label: string;
  keywords: string[];
  color: string;
}

export interface LiveDataset {
  visits: VisitRecord[];
  storeDeltas: StoreDeltaRecord[];
  storeReferences: StoreReferenceRow[];
  cities: string[];
  stores: { idStore: string; namaStoreBaku: string; kotaBaku: string; jenisStore: StoreType; visitCount: number }[];
  totalCuratedPhotos: number; // Strictly deduplicated by unique ID Foto Baru
  totalCatalogFallbackPhotos: number;
  lastFetchedAt: string;
}
