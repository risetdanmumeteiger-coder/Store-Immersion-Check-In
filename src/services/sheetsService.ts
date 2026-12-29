import { LiveDataset, StoreType } from '../types/immersion';
import { csvRowsToObjects, parseCSV } from '../utils/csvParser';
import {
  buildEnrichedDataset,
  IGNORED_CHECKIN_COLUMNS,
  IGNORED_DRIVE_PHOTO_COLUMNS,
} from '../utils/scoring';

const SPREADSHEET_ID = '1uAftF5IFQ1RjaZQWsyYCxyt_sieo4hFhIOc1dels5Z8';

const SHEET_NAMES = {
  checkIn: 'Store Immersion Check In',
  drivePhotos: 'Foto Drive Terbaru',
  catalogPhotos: 'Dokumentasi Foto',
  storeRef: 'Referensi Store',
} as const;

async function fetchSheetCSV(
  sheetName: string,
  cacheBust: number,
  tqQuery?: string,
): Promise<string> {
  const tqParam = tqQuery ? `&tq=${encodeURIComponent(tqQuery)}` : '';
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}${tqParam}&_ts=${cacheBust}`;
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Gagal memuat sheet "${sheetName}" (HTTP ${response.status})`);
  }
  const text = await response.text();
  if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
    throw new Error(`Sheet "${sheetName}" mengembalikan halaman HTML bukan CSV. Pastikan akses publik aktif.`);
  }
  return text;
}

export async function fetchLiveDataset(): Promise<LiveDataset> {
  const ts = Date.now();

  const [checkInText, drivePhotosText, catalogPhotosText, storeRefText] = await Promise.all([
    fetchSheetCSV(SHEET_NAMES.checkIn, ts),
    // Explicitly restrict Foto Drive Terbaru to columns A:M so internal columns N:R never travel over the wire
    fetchSheetCSV(SHEET_NAMES.drivePhotos, ts, 'SELECT A,B,C,D,E,F,G,H,I,J,K,L,M'),
    fetchSheetCSV(SHEET_NAMES.catalogPhotos, ts),
    fetchSheetCSV(SHEET_NAMES.storeRef, ts),
  ]);

  const checkInRows = csvRowsToObjects(parseCSV(checkInText), IGNORED_CHECKIN_COLUMNS);
  // Also strip N:R during parsing as defense-in-depth
  const drivePhotoRows = csvRowsToObjects(parseCSV(drivePhotosText), IGNORED_DRIVE_PHOTO_COLUMNS);
  const catalogPhotoRows = csvRowsToObjects(parseCSV(catalogPhotosText));
  const referenceRows = csvRowsToObjects(parseCSV(storeRefText));

  const enriched = buildEnrichedDataset(checkInRows, drivePhotoRows, catalogPhotoRows, referenceRows);

  const cities = Array.from(new Set(enriched.visits.map((v) => v.kotaBaku).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'id'),
  );

  const storeMap = new Map<
    string,
    { idStore: string; namaStoreBaku: string; kotaBaku: string; jenisStore: StoreType; visitCount: number }
  >();
  for (const v of enriched.visits) {
    const existing = storeMap.get(v.idStore);
    if (existing) {
      existing.visitCount += 1;
    } else {
      storeMap.set(v.idStore, {
        idStore: v.idStore,
        namaStoreBaku: v.namaStoreBaku,
        kotaBaku: v.kotaBaku,
        jenisStore: v.jenisStore,
        visitCount: 1,
      });
    }
  }
  const stores = Array.from(storeMap.values()).sort((a, b) =>
    a.namaStoreBaku.localeCompare(b.namaStoreBaku, 'id'),
  );

  const now = new Date();
  const lastFetchedAt = now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return {
    visits: enriched.visits,
    storeDeltas: enriched.storeDeltas,
    storeReferences: enriched.storeReferences,
    cities,
    stores,
    totalCuratedPhotos: enriched.totalCuratedPhotos,
    totalCatalogFallbackPhotos: enriched.totalCatalogFallbackPhotos,
    lastFetchedAt,
  };
}
