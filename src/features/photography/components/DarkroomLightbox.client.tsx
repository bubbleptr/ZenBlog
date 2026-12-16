import { useEffect, useState } from 'react';
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiCloseLine,
  RiInformationLine,
} from '@remixicon/react';
import type { Language } from '@/i18n/config';
import type { TranslationDictionary } from '@/shared/i18n/types';
import type { PhotographyPhotoItem } from '@/types/content';

interface DarkroomLightboxProps {
  photos: PhotographyPhotoItem[];
  initialIndex: number;
  bookTitle: string;
  bookLocation?: string;
  lang: Language;
  t: TranslationDictionary;
  onClose: () => void;
  onActiveIndexChange?: (index: number) => void;
}

function formatPhotoTimestamp(date: Date | undefined, lang: Language): string | undefined {
  if (!date) return undefined;
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return undefined;
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  if (lang === 'zh') return `${y}.${m}.${d}`;
  return `${y}.${m}.${d}`;
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export default function DarkroomLightbox({
  photos,
  initialIndex,
  bookTitle,
  bookLocation,
  lang,
  t,
  onClose,
  onActiveIndexChange,
}: DarkroomLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [infoOpen, setInfoOpen] = useState(false);

  const total = photos.length;
  const current = photos[activeIndex];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    onActiveIndexChange?.(activeIndex);
  }, [activeIndex, onActiveIndexChange]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : prev));
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveIndex((prev) => (prev < total - 1 ? prev + 1 : prev));
        return;
      }
      if (event.key === 'i' || event.key === 'I') {
        event.preventDefault();
        setInfoOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, total]);

  if (!current) return null;

  const cameraLine = [current.exif?.brand, current.exif?.model].filter(Boolean).join(' ');
  const exposureParts = [
    current.exif?.focalLength,
    current.exif?.aperture,
    current.exif?.shutterSpeed,
    current.exif?.iso ? `ISO ${current.exif.iso}` : undefined,
  ].filter(Boolean);
  const dimensions =
    current.imageWidth && current.imageHeight
      ? `${current.imageWidth} × ${current.imageHeight}`
      : undefined;
  const capturedDate = formatPhotoTimestamp(current.shotDate, lang);
  const locationText = current.location ?? bookLocation;

  const hasSidebarData = Boolean(
    capturedDate ||
    locationText ||
    cameraLine ||
    current.exif?.lens ||
    exposureParts.length > 0 ||
    dimensions ||
    current.caption,
  );

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-[#191918] text-zinc-200 sm:flex-row"
      role="dialog"
      aria-modal="true"
      aria-label={current.title ?? bookTitle}
    >
      {/* Main darkroom stage */}
      <div className="flex min-h-0 flex-1 flex-col justify-between px-4 py-4 sm:px-[3.4vw] sm:py-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 font-mono text-[11px] tracking-[0.06em] text-zinc-400">
            <span className="truncate">{current.title ?? bookTitle}</span>
            {capturedDate && <span className="ml-3 text-zinc-500">{capturedDate}</span>}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300"
            aria-label={t['photography.lightbox.close']}
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        {/* Center photograph */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center py-3 sm:py-5">
          <img
            key={current.imageSrc}
            src={current.imageSrc}
            srcSet={current.imageSrcSet}
            sizes="100vw"
            alt={current.title ?? bookTitle}
            className="max-h-[calc(100dvh-10rem)] max-w-full object-contain shadow-[0_24px_64px_rgb(0_0_0/0.65)] select-none"
            decoding="async"
          />
        </div>

        {/* Bottom chrome */}
        <div className="flex items-center justify-between gap-4 font-mono text-[11px] tracking-[0.04em] text-zinc-400">
          <div className="hidden min-w-0 flex-1 truncate sm:block">
            {current.caption ?? locationText ?? ''}
          </div>

          <div className="flex items-center gap-3 tabular-nums">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-300 transition-opacity hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
              aria-label={t['photography.lightbox.prev']}
            >
              <RiArrowLeftLine size={16} />
            </button>
            <span className="text-zinc-300">
              {padTwo(activeIndex + 1)} / {padTwo(total)}
            </span>
            <button
              type="button"
              disabled={activeIndex >= total - 1}
              onClick={() => setActiveIndex((prev) => Math.min(total - 1, prev + 1))}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-300 transition-opacity hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
              aria-label={t['photography.lightbox.next']}
            >
              <RiArrowRightLine size={16} />
            </button>
          </div>

          <div className="flex flex-1 justify-end">
            {hasSidebarData && (
              <button
                type="button"
                onClick={() => setInfoOpen((prev) => !prev)}
                aria-expanded={infoOpen}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-2.5 text-[11px] tracking-[0.06em] transition-colors ${
                  infoOpen ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <RiInformationLine size={15} />
                <span>{t['photography.lightbox.info']}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Editorial EXIF sidebar */}
      {infoOpen && hasSidebarData && (
        <aside className="max-h-[42dvh] w-full shrink-0 overflow-y-auto border-t border-black/10 bg-[#faf9f6] px-6 py-6 text-zinc-900 sm:max-h-none sm:w-80 sm:border-t-0 sm:border-l dark:border-white/10 dark:bg-[#222220] dark:text-zinc-100">
          <div className="mb-5 flex items-baseline justify-between border-b border-black/10 pb-3 dark:border-white/10">
            <h2 className="font-display text-lg font-normal tracking-tight">
              {t['photography.lightbox.info']}
            </h2>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {padTwo(activeIndex + 1)} / {padTwo(total)}
            </span>
          </div>

          <dl className="space-y-4 text-xs">
            {capturedDate && (
              <div className="border-b border-black/8 pb-3 dark:border-white/8">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.time']}
                </dt>
                <dd className="mt-1 font-mono text-zinc-800 dark:text-zinc-200">{capturedDate}</dd>
              </div>
            )}

            {locationText && (
              <div className="border-b border-black/8 pb-3 dark:border-white/8">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.location']}
                </dt>
                <dd className="mt-1 text-zinc-800 dark:text-zinc-200">{locationText}</dd>
              </div>
            )}

            {(cameraLine || current.exif?.lens) && (
              <div className="border-b border-black/8 pb-3 dark:border-white/8">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.cameraAndLens']}
                </dt>
                <dd className="mt-1 space-y-0.5 font-mono text-zinc-800 dark:text-zinc-200">
                  {cameraLine && <div>{cameraLine}</div>}
                  {current.exif?.lens && (
                    <div className="text-zinc-600 dark:text-zinc-400">{current.exif.lens}</div>
                  )}
                </dd>
              </div>
            )}

            {exposureParts.length > 0 && (
              <div className="border-b border-black/8 pb-3 dark:border-white/8">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.exposure']}
                </dt>
                <dd className="mt-1.5 grid grid-cols-2 gap-y-2 font-mono text-zinc-800 dark:text-zinc-200 tabular-nums">
                  {current.exif?.focalLength && (
                    <div>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {t['photography.exif.focalLength']}
                      </span>
                      {current.exif.focalLength}
                    </div>
                  )}
                  {current.exif?.aperture && (
                    <div>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {t['photography.exif.aperture']}
                      </span>
                      {current.exif.aperture}
                    </div>
                  )}
                  {current.exif?.shutterSpeed && (
                    <div>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {t['photography.exif.shutter']}
                      </span>
                      {current.exif.shutterSpeed}
                    </div>
                  )}
                  {current.exif?.iso && (
                    <div>
                      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                        {t['photography.exif.iso']}
                      </span>
                      {current.exif.iso}
                    </div>
                  )}
                </dd>
              </div>
            )}

            {dimensions && (
              <div className="border-b border-black/8 pb-3 dark:border-white/8">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.dimensions']}
                </dt>
                <dd className="mt-1 font-mono text-zinc-800 dark:text-zinc-200 tabular-nums">
                  {dimensions}
                </dd>
              </div>
            )}

            {current.caption && (
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  {t['photography.exif.note']}
                </dt>
                <dd className="mt-1 leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {current.caption}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      )}
    </div>
  );
}
