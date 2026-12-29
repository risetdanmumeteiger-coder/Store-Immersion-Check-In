import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FolderOpen, X } from 'lucide-react';
import { FieldPhoto } from '../types/immersion';
import { SafeImage } from './SafeImage';

interface LightboxModalProps {
  photos: FieldPhoto[];
  currentIndex: number;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
  storeName?: string;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
  storeName,
}) => {
  const photo = photos[currentIndex];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((currentIndex + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [currentIndex, onChangeIndex, onClose, photos.length]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau foto ${photo.kategoriFoto}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-5xl max-h-[92vh] bg-white rounded-lg overflow-hidden border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 border-b border-slate-200 bg-white">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">
              {photo.kategoriFoto}
              {storeName ? ` · ${storeName}` : ''}
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
              {currentIndex + 1} / {photos.length} · {photo.statusKurasi || photo.tier}
              {photo.siklusKunjungan ? ` · ${photo.siklusKunjungan}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={photo.urlFoto}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-md transition-colors whitespace-nowrap"
            >
              Buka di Google Drive
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lightbox"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Image area */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[420px] bg-slate-950 flex items-center justify-center overflow-hidden">
          <SafeImage
            src={photo.urlGambar}
            fallbackLinkUrl={photo.urlFoto}
            alt={`${photo.kategoriFoto} - ${photo.namaFile}`}
            label={photo.namaFile}
            containerClassName="w-full h-full flex items-center justify-center bg-slate-950"
            className="max-h-[64vh] w-auto max-w-full object-contain"
          />

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((currentIndex - 1 + photos.length) % photos.length)}
                aria-label="Foto sebelumnya"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-md bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((currentIndex + 1) % photos.length)}
                aria-label="Foto berikutnya"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-md bg-white/90 hover:bg-white text-slate-900 shadow-sm cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Footer metadata */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50 text-xs">
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">
              {photo.keteranganFoto || 'Tidak ada keterangan tambahan.'}
            </p>
            <p className="text-slate-500 font-mono text-[11px] truncate mt-0.5">
              {photo.namaFile}
              {photo.catatanVerifikasi ? ` · Verifikasi: ${photo.catatanVerifikasi}` : ''}
            </p>
          </div>
          {photo.urlFolder && (
            <a
              href={photo.urlFolder}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-orange-700 font-medium whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Folder Drive Store
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
