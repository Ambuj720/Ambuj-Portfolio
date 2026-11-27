import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MediaType } from '../types';
import { MediaFrame } from './MediaFrame';

export interface LightboxItem {
  title: string;
  subtitle?: string;
  url: string;
  driveFileId?: string;
  mediaType: MediaType;
}

interface LightboxModalProps {
  items: LightboxItem[];
  activeIndex: number;
  onClose: () => void;
  onNavigateIndex: (index: number) => void;
  privateAccessToken?: string | null;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onNavigateIndex,
  privateAccessToken = null,
}: LightboxModalProps) {
  const activeItem = items[activeIndex];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 1) {
        onNavigateIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onNavigateIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onClose, onNavigateIndex]);

  if (!activeItem) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Media viewer: ${activeItem.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#07070A]/95 backdrop-blur-md"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold text-white truncate">
            {activeItem.title}
          </h2>
          {activeItem.subtitle && (
            <p className="text-xs text-zinc-400 truncate mt-0.5">{activeItem.subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {items.length > 1 && (
            <span className="font-mono text-xs tabular-nums text-zinc-400">
              {activeIndex + 1} / {items.length}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen viewer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Media Stage */}
      <div className="relative flex flex-1 items-center justify-center p-4 sm:p-8 overflow-hidden">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigateIndex((activeIndex - 1 + items.length) % items.length)}
            aria-label="Previous media item"
            className="absolute left-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0B0B0F]/80 text-white hover:bg-[#181822] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div className="h-full max-h-[82vh] w-full max-w-5xl flex items-center justify-center">
          <MediaFrame
            url={activeItem.url}
            driveFileId={activeItem.driveFileId}
            mediaType={activeItem.mediaType}
            alt={activeItem.title}
            interactiveVideo
            privateAccessToken={privateAccessToken}
            className="h-full w-full rounded-xl border border-white/10"
            imgClassName="h-full w-full object-contain bg-black/60"
          />
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigateIndex((activeIndex + 1) % items.length)}
            aria-label="Next media item"
            className="absolute right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0B0B0F]/80 text-white hover:bg-[#181822] transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
