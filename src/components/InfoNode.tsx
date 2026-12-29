import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, X } from 'lucide-react';
import { VARIABLE_GLOSSARY, VariableGlossaryEntry } from '../utils/variableGlossary';

interface InfoNodeProps {
  glossaryKey?: string;
  entry?: VariableGlossaryEntry;
  className?: string;
  size?: 'sm' | 'xs';
}

const POPOVER_WIDTH = 280;

/**
 * Compact clickable info-node popover explaining a variable's data definition,
 * formula/scale, and business context. Rendered via portal so it never clips
 * inside overflow-auto tables or sticky headers.
 */
export const InfoNode: React.FC<InfoNodeProps> = ({
  glossaryKey,
  entry: customEntry,
  className = '',
  size = 'sm',
}) => {
  const entry = customEntry ?? (glossaryKey ? VARIABLE_GLOSSARY[glossaryKey] : undefined);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estHeight = popoverRef.current?.offsetHeight || 190;
    const pad = 10;

    let left = rect.left + rect.width / 2 - POPOVER_WIDTH / 2;
    if (left < pad) left = pad;
    if (left + POPOVER_WIDTH > window.innerWidth - pad) {
      left = window.innerWidth - POPOVER_WIDTH - pad;
    }

    let top = rect.bottom + 8;
    if (top + estHeight > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - estHeight - 8);
    }

    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (open) {
      updatePosition();
    }
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  if (!entry) return null;

  const iconCls = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Info definisi: ${entry.title}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-center rounded-full text-slate-400 hover:text-orange-600 focus:outline-none focus:text-orange-600 transition-colors cursor-pointer align-middle shrink-0 ${
          open ? 'text-orange-600' : ''
        } ${className}`}
        title={`Definisi & konteks: ${entry.title}`}
      >
        <Info className={iconCls} aria-hidden="true" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={`Definisi variabel ${entry.title}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords ? `${coords.top}px` : '-9999px',
              left: coords ? `${coords.left}px` : '-9999px',
              width: `${POPOVER_WIDTH}px`,
              zIndex: 9999,
            }}
            className="bg-white border border-slate-200 rounded-lg shadow-xl p-3 text-left text-xs text-slate-700 leading-relaxed"
          >
            <div className="flex items-start justify-between gap-2 pb-1.5 mb-2 border-b border-slate-100">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-orange-600">
                  {entry.category}
                </span>
                <p className="text-xs font-bold text-slate-900 leading-snug">{entry.title}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup popup info"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-0.5 rounded cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2 text-[11px]">
              <div>
                <span className="font-semibold text-slate-800">Definisi Data: </span>
                <span>{entry.definition}</span>
              </div>
              {entry.formula && (
                <div className="bg-slate-50 border border-slate-100 rounded px-2 py-1.5 text-slate-600">
                  <span className="font-semibold text-slate-700">Skala / Rumus: </span>
                  <span>{entry.formula}</span>
                </div>
              )}
              <div>
                <span className="font-semibold text-slate-800">Konteks: </span>
                <span className="text-slate-600">{entry.context}</span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
