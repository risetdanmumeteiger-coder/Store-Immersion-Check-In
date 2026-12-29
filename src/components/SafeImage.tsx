import React, { useEffect, useState } from 'react';
import { ExternalLink, ImageOff } from 'lucide-react';

interface SafeImageProps {
  src: string;
  fallbackLinkUrl?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  label?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallbackLinkUrl,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  label,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    const link = fallbackLinkUrl || src;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center border border-slate-200 ${containerClassName}`}
      >
        <ImageOff className="w-6 h-6 text-slate-400 mb-2" aria-hidden="true" />
        <p className="text-xs font-medium text-slate-700 mb-1 line-clamp-2">
          {label || alt || 'Pratinjau foto tidak dapat dimuat'}
        </p>
        <p className="text-[11px] text-slate-500 mb-2.5">
          Tautan eksternal mungkin membatasi tampilan langsung
        </p>
        {link && /^https?:\/\//i.test(link) && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-800 underline underline-offset-2 whitespace-nowrap"
          >
            Buka Foto Asli
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${containerClassName}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
};
