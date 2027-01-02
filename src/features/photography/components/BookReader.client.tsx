import { useCallback, useEffect, useRef, useState } from 'react';
import { RiArrowLeftLine, RiArrowRightLine, RiCloseLine, RiLayoutGridLine } from '@remixicon/react';
import type { Language } from '@/i18n/config';
import type { TranslationDictionary } from '@/shared/i18n/types';
import type {
  PhotographySpread,
  PhotographySpreadPhoto,
} from '@/features/photography/spread-composer';
import DarkroomLightbox from '@/features/photography/components/DarkroomLightbox.client';
import type { PhotographyBookDetail } from '@/types/content';
import '@/features/photography/styles/photography.css';

interface BookReaderProps {
  book: PhotographyBookDetail;
  spreads: PhotographySpread[];
  photoToSpreadIndex: Record<number, number>;
  shelfHref: string;
  lang: Language;
  t: TranslationDictionary;
}

interface FlipState {
  fromIndex: number;
  toIndex: number;
  direction: 1 | -1;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function isPortrait(photo: PhotographySpreadPhoto['photo']): boolean {
  if (!photo.imageWidth || !photo.imageHeight) return false;
  return photo.imageHeight > photo.imageWidth;
}

function renderHalfPageContent(
  spread: PhotographySpread,
  side: 'left' | 'right',
  book: PhotographyBookDetail,
  lang: Language,
  onOpenPhoto: (photoIndex: number) => void,
) {
  if (spread.kind === 'panoramic' && spread.panoramicPhoto) {
    const item = spread.panoramicPhoto;
    return (
      <div
        className="relative h-full overflow-hidden bg-zinc-200/40 dark:bg-zinc-800/40"
        style={{
          width: '200%',
          transform: side === 'right' ? 'translateX(-50%)' : undefined,
        }}
      >
        <button
          type="button"
          onClick={() => onOpenPhoto(item.photoIndex)}
          className="block h-full w-full cursor-zoom-in border-0 bg-transparent p-0"
          aria-label={item.photo.title ?? book.title}
        >
          <img
            src={item.photo.imageSrc}
            srcSet={item.photo.imageSrcSet}
            sizes="90vw"
            alt={item.photo.title ?? book.title}
            className="h-full w-full object-cover"
            decoding="async"
          />
        </button>
      </div>
    );
  }

  if (spread.kind === 'title') {
    if (side === 'left') {
      return (
        <div className="flex h-full flex-col justify-between p-[11%] text-zinc-900 dark:text-zinc-100">
          <div
            className={`flex items-baseline justify-between font-mono text-[11px] text-zinc-400 dark:text-zinc-500 ${
              lang === 'zh' ? 'tracking-[0.06em]' : 'tracking-[0.09em]'
            }`}
          >
            <span
              className={`font-display text-xs tracking-normal text-zinc-600 dark:text-zinc-300 ${
                lang === 'en' ? 'italic' : ''
              }`}
            >
              {lang === 'zh' ? '摄影集' : 'Photobook'}
            </span>
            <span className="tabular-nums">Nº {padTwo(book.issue)}</span>
          </div>

          <div className="my-auto py-4">
            {book.secondaryTitle && (
              <p className="mb-1.5 text-xs tracking-[0.06em] text-zinc-500 dark:text-zinc-400">
                {book.secondaryTitle}
              </p>
            )}
            <h1 className="font-display text-[clamp(1.6rem,3.4vw,3.1rem)] font-normal leading-[1.06] tracking-[-0.02em] text-balance text-zinc-900 dark:text-zinc-100">
              {book.title}
            </h1>
            <p className="mt-3 font-mono text-[11px] tracking-[0.06em] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {book.dateRangeLabel}
            </p>
          </div>

          <div className="space-y-1.5">
            {book.theme && (
              <p className="font-display text-sm text-zinc-700 dark:text-zinc-300">{book.theme}</p>
            )}
            {book.note && (
              <p className="line-clamp-3 text-xs leading-relaxed text-pretty text-zinc-500 dark:text-zinc-400">
                {book.note}
              </p>
            )}
          </div>
        </div>
      );
    }

    if (spread.rightPhoto) {
      const item = spread.rightPhoto;
      return (
        <div className="flex h-full items-center justify-center p-[11%]">
          <button
            type="button"
            onClick={() => onOpenPhoto(item.photoIndex)}
            className="group relative block max-h-full max-w-full cursor-zoom-in border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            aria-label={item.photo.title ?? book.title}
          >
            <img
              src={item.photo.imageSrc}
              srcSet={item.photo.imageSrcSet}
              sizes="45vw"
              alt={item.photo.title ?? book.title}
              className="max-h-full max-w-full object-contain shadow-[0_2px_10px_rgb(0_0_0/0.06)] transition-opacity duration-200 group-hover:opacity-95"
              decoding="async"
            />
          </button>
        </div>
      );
    }

    return <div className="h-full w-full" />;
  }

  const item = side === 'left' ? spread.leftPhoto : spread.rightPhoto;
  const pageNumber = side === 'left' ? spread.leftPageNumber : spread.rightPageNumber;

  if (!item) {
    return (
      <div className="relative h-full w-full">
        <span
          className={`absolute bottom-[6%] font-display text-[11px] italic text-zinc-400 dark:text-zinc-500 tabular-nums ${
            side === 'left' ? 'left-[8%]' : 'right-[8%]'
          }`}
        >
          {pageNumber}
        </span>
      </div>
    );
  }

  const isBleed =
    (spread.kind === 'bleed-left-inset-right' && side === 'left') ||
    (spread.kind === 'inset-left-bleed-right' && side === 'right');

  if (isBleed) {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenPhoto(item.photoIndex)}
          className="block h-full w-full cursor-zoom-in border-0 bg-transparent p-0"
          aria-label={item.photo.title ?? book.title}
        >
          <img
            src={item.photo.imageSrc}
            srcSet={item.photo.imageSrcSet}
            sizes="50vw"
            alt={item.photo.title ?? book.title}
            className="h-full w-full object-cover"
            decoding="async"
          />
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center p-[12%]">
      <button
        type="button"
        onClick={() => onOpenPhoto(item.photoIndex)}
        className={`group relative flex max-h-[84%] max-w-full cursor-zoom-in items-center justify-center border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
          isPortrait(item.photo) ? 'h-[82%]' : 'w-[92%]'
        }`}
        aria-label={item.photo.title ?? book.title}
      >
        <img
          src={item.photo.imageSrc}
          srcSet={item.photo.imageSrcSet}
          sizes="42vw"
          alt={item.photo.title ?? book.title}
          className="max-h-full max-w-full object-contain shadow-[0_2px_10px_rgb(0_0_0/0.06)] transition-opacity duration-200 group-hover:opacity-95"
          decoding="async"
        />
      </button>

      {item.photo.caption && (
        <p className="mt-3 max-w-[82%] text-center text-xs leading-relaxed text-pretty text-zinc-500 dark:text-zinc-400">
          {item.photo.caption}
        </p>
      )}

      <span
        className={`absolute bottom-[6%] font-display text-[11px] italic text-zinc-400 dark:text-zinc-500 tabular-nums ${
          side === 'left' ? 'left-[8%]' : 'right-[8%]'
        }`}
      >
        {pageNumber}
      </span>
    </div>
  );
}

export default function BookReader({
  book,
  spreads,
  photoToSpreadIndex,
  shelfHref,
  lang,
  t,
}: BookReaderProps) {
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [flipState, setFlipState] = useState<FlipState | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState<number | null>(null);
  const [mobileSlideIndex, setMobileSlideIndex] = useState(0);

  const flipTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const totalSpreads = spreads.length;
  const currentSpread = spreads[spreadIndex] ?? spreads[0];
  const totalPages = totalSpreads * 2;
  const mobileSlideCount = book.photos.length + 1;

  const clearFlipTimer = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearFlipTimer();
  }, [clearFlipTimer]);

  // Warm adjacent spreads and full book photos in browser cache for instant page turns
  useEffect(() => {
    const urls = new Set<string>();
    const adjacent = [spreads[spreadIndex - 1], spreads[spreadIndex + 1]];
    for (const s of adjacent) {
      if (!s) continue;
      if (s.leftPhoto) urls.add(s.leftPhoto.photo.imageSrc);
      if (s.rightPhoto) urls.add(s.rightPhoto.photo.imageSrc);
      if (s.panoramicPhoto) urls.add(s.panoramicPhoto.photo.imageSrc);
    }
    for (const photo of book.photos) {
      urls.add(photo.imageSrc);
    }
    const preloaded: HTMLImageElement[] = [];
    for (const src of urls) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      preloaded.push(img);
    }
    return () => {
      preloaded.length = 0;
    };
  }, [book.photos, spreadIndex, spreads]);

  const goToSpread = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= totalSpreads || nextIndex === spreadIndex) return;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isDesktop = window.innerWidth >= 768;

      if (reduced || !isDesktop || Math.abs(nextIndex - spreadIndex) > 1) {
        clearFlipTimer();
        setFlipState(null);
        setSpreadIndex(nextIndex);
        return;
      }

      const direction: 1 | -1 = nextIndex > spreadIndex ? 1 : -1;
      clearFlipTimer();
      setFlipState({ fromIndex: spreadIndex, toIndex: nextIndex, direction });

      flipTimerRef.current = window.setTimeout(() => {
        setSpreadIndex(nextIndex);
        setFlipState(null);
        flipTimerRef.current = null;
      }, 470);
    },
    [clearFlipTimer, spreadIndex, totalSpreads],
  );

  useEffect(() => {
    if (lightboxPhotoIndex !== null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && contactOpen) {
        event.preventDefault();
        setContactOpen(false);
        return;
      }
      if (contactOpen) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSlideIndex((prev) => Math.max(0, prev - 1));
        } else {
          goToSpread(spreadIndex - 1);
        }
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSlideIndex((prev) => Math.min(mobileSlideCount - 1, prev + 1));
        } else {
          goToSpread(spreadIndex + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [contactOpen, goToSpread, lightboxPhotoIndex, mobileSlideCount, spreadIndex]);

  const handleOpenPhoto = useCallback((photoIndex: number) => {
    setLightboxPhotoIndex(photoIndex);
  }, []);

  const handleLightboxPhotoChange = useCallback(
    (photoIndex: number) => {
      const targetSpread = photoToSpreadIndex[photoIndex];
      if (typeof targetSpread === 'number' && targetSpread !== spreadIndex) {
        setSpreadIndex(targetSpread);
      }
      setMobileSlideIndex(photoIndex + 1);
    },
    [photoToSpreadIndex, spreadIndex],
  );

  // Determine which spread backs each half during a 3D flip
  const activeFlip = flipState;
  const leftUnderlyingSpread = activeFlip
    ? activeFlip.direction === 1
      ? spreads[activeFlip.fromIndex]
      : spreads[activeFlip.toIndex]
    : currentSpread;
  const rightUnderlyingSpread = activeFlip
    ? activeFlip.direction === 1
      ? spreads[activeFlip.toIndex]
      : spreads[activeFlip.fromIndex]
    : currentSpread;

  const highlightedPhotoIndices = new Set<number>();
  if (currentSpread?.leftPhoto) highlightedPhotoIndices.add(currentSpread.leftPhoto.photoIndex);
  if (currentSpread?.rightPhoto) highlightedPhotoIndices.add(currentSpread.rightPhoto.photoIndex);
  if (currentSpread?.panoramicPhoto)
    highlightedPhotoIndices.add(currentSpread.panoramicPhoto.photoIndex);

  return (
    <div className="flex h-dvh w-full flex-col justify-between overflow-hidden bg-[#efeeeb] text-ink dark:bg-[#171716]">
      {/* Top quiet reading chrome */}
      <header className="flex shrink-0 items-center justify-between gap-4 px-5 py-3 sm:px-[3.4vw] sm:py-5">
        <a
          href={shelfHref}
          className="inline-flex min-h-11 items-center gap-1.5 font-mono text-xs tracking-[0.04em] text-zinc-600 no-underline transition-colors hover:text-accent dark:text-zinc-400"
        >
          <RiArrowLeftLine size={15} />
          <span>{t['photography.backToShelf']}</span>
        </a>

        <div className="min-w-0 truncate text-center font-mono text-xs tracking-[0.06em] text-zinc-700 dark:text-zinc-300">
          <span>Nº {padTwo(book.issue)}</span>
          <span className="mx-2 text-zinc-400">·</span>
          <span>{book.title}</span>
        </div>

        <button
          type="button"
          onClick={() => setContactOpen(true)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-mono text-xs tracking-[0.04em] text-zinc-600 transition-colors hover:text-accent dark:text-zinc-400"
        >
          <RiLayoutGridLine size={15} />
          <span>{t['photography.reader.index']}</span>
        </button>
      </header>

      {/* Desktop Spread Stage */}
      <div className="photo-spread-stage hidden min-h-0 flex-1 items-center justify-center px-6 md:flex">
        <div
          className="photo-spread-book"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
            touchStartXRef.current = null;
            if (dx > 50) goToSpread(spreadIndex - 1);
            if (dx < -50) goToSpread(spreadIndex + 1);
          }}
        >
          {/* Base Left & Right Pages */}
          <div className="grid h-full w-full grid-cols-2 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[3px]">
            <div className="relative h-full min-h-0 w-full overflow-hidden">
              {leftUnderlyingSpread &&
                renderHalfPageContent(leftUnderlyingSpread, 'left', book, lang, handleOpenPhoto)}
              {/* Edge click zone for previous spread */}
              {spreadIndex > 0 && !activeFlip && (
                <button
                  type="button"
                  onClick={() => goToSpread(spreadIndex - 1)}
                  className="absolute inset-y-0 left-0 z-10 w-[14%] cursor-w-resize border-0 bg-transparent p-0"
                  aria-label={t['photography.reader.prevSpread']}
                />
              )}
            </div>

            <div className="relative h-full min-h-0 w-full overflow-hidden">
              {rightUnderlyingSpread &&
                renderHalfPageContent(rightUnderlyingSpread, 'right', book, lang, handleOpenPhoto)}
              {/* Edge click zone for next spread */}
              {spreadIndex < totalSpreads - 1 && !activeFlip && (
                <button
                  type="button"
                  onClick={() => goToSpread(spreadIndex + 1)}
                  className="absolute inset-y-0 right-0 z-10 w-[14%] cursor-e-resize border-0 bg-transparent p-0"
                  aria-label={t['photography.reader.nextSpread']}
                />
              )}
            </div>
          </div>

          {/* 3D Turning Page Leaf */}
          {activeFlip && (
            <div
              key={`${activeFlip.fromIndex}-${activeFlip.toIndex}`}
              className={`photo-flip-leaf ${
                activeFlip.direction === 1
                  ? 'photo-flip-leaf--forward'
                  : 'photo-flip-leaf--backward'
              }`}
            >
              <div className="photo-flip-face">
                {activeFlip.direction === 1
                  ? renderHalfPageContent(
                      spreads[activeFlip.fromIndex]!,
                      'right',
                      book,
                      lang,
                      handleOpenPhoto,
                    )
                  : renderHalfPageContent(
                      spreads[activeFlip.fromIndex]!,
                      'left',
                      book,
                      lang,
                      handleOpenPhoto,
                    )}
              </div>
              <div
                className={`photo-flip-face ${
                  activeFlip.direction === 1
                    ? 'photo-flip-face--back-forward'
                    : 'photo-flip-face--back-backward'
                }`}
              >
                {activeFlip.direction === 1
                  ? renderHalfPageContent(
                      spreads[activeFlip.toIndex]!,
                      'left',
                      book,
                      lang,
                      handleOpenPhoto,
                    )
                  : renderHalfPageContent(
                      spreads[activeFlip.toIndex]!,
                      'right',
                      book,
                      lang,
                      handleOpenPhoto,
                    )}
              </div>
            </div>
          )}

          {/* Center Spine Gutter */}
          <div className="photo-spread-gutter" />
        </div>
      </div>

      {/* Mobile Single-Page Reader */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center px-4 md:hidden"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (dx > 45) setMobileSlideIndex((prev) => Math.max(0, prev - 1));
          if (dx < -45) setMobileSlideIndex((prev) => Math.min(mobileSlideCount - 1, prev + 1));
        }}
      >
        <div className="flex h-full max-h-[68dvh] w-full flex-col justify-between rounded-[3px] bg-[#fffefa] p-6 shadow-[0_12px_32px_rgb(0_0_0/0.12)] dark:bg-[#1f1f1d]">
          {mobileSlideIndex === 0 ? (
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-baseline justify-between font-mono text-[11px] text-zinc-400">
                <span
                  className={`font-display text-zinc-600 dark:text-zinc-300 ${
                    lang === 'en' ? 'italic' : ''
                  }`}
                >
                  {lang === 'zh' ? '摄影集' : 'Photobook'}
                </span>
                <span>Nº {padTwo(book.issue)}</span>
              </div>
              <div className="my-auto">
                {book.secondaryTitle && (
                  <p className="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {book.secondaryTitle}
                  </p>
                )}
                <h1 className="font-display text-3xl font-normal leading-tight text-balance text-zinc-900 dark:text-zinc-100">
                  {book.title}
                </h1>
                <p className="mt-2 font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {book.dateRangeLabel}
                </p>
              </div>
              <div className="space-y-1">
                {book.theme && (
                  <p className="font-display text-sm text-zinc-700 dark:text-zinc-300">
                    {book.theme}
                  </p>
                )}
                {book.note && (
                  <p className="text-xs leading-relaxed text-pretty text-zinc-500 dark:text-zinc-400">
                    {book.note}
                  </p>
                )}
              </div>
            </div>
          ) : (
            (() => {
              const photoIdx = mobileSlideIndex - 1;
              const photo = book.photos[photoIdx];
              if (!photo) return null;
              return (
                <div className="flex h-full flex-col items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenPhoto(photoIdx)}
                    className="flex min-h-0 w-full flex-1 cursor-zoom-in items-center justify-center border-0 bg-transparent p-0"
                    aria-label={photo.title ?? book.title}
                  >
                    <img
                      src={photo.imageSrc}
                      srcSet={photo.imageSrcSet}
                      sizes="92vw"
                      alt={photo.title ?? book.title}
                      className="max-h-full max-w-full object-contain"
                      decoding="async"
                    />
                  </button>
                  <div className="flex w-full items-baseline justify-between font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="truncate">{photo.caption ?? photo.title ?? ''}</span>
                    <span className="ml-3 shrink-0 font-display italic tabular-nums">
                      {padTwo(photoIdx + 1)}
                    </span>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>

      {/* Bottom quiet reading chrome */}
      <footer className="flex shrink-0 items-center justify-between gap-4 px-5 py-3 font-mono text-[11px] tracking-[0.04em] text-zinc-500 sm:px-[3.4vw] sm:py-5 dark:text-zinc-400">
        <div className="hidden min-w-0 flex-1 truncate sm:block">{book.theme ?? ''}</div>

        {/* Desktop spread controls */}
        <div className="hidden items-center gap-2 tabular-nums md:flex">
          <button
            type="button"
            disabled={spreadIndex === 0}
            onClick={() => goToSpread(spreadIndex - 1)}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-600 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-300"
            aria-label={t['photography.reader.prevSpread']}
          >
            <RiArrowLeftLine size={15} />
          </button>
          <span className="text-zinc-700 dark:text-zinc-200">
            {padTwo(currentSpread?.leftPageNumber ?? 1)}–
            {padTwo(currentSpread?.rightPageNumber ?? 2)} / {padTwo(totalPages)}
          </span>
          <button
            type="button"
            disabled={spreadIndex >= totalSpreads - 1}
            onClick={() => goToSpread(spreadIndex + 1)}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-600 transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-300"
            aria-label={t['photography.reader.nextSpread']}
          >
            <RiArrowRightLine size={15} />
          </button>
        </div>

        {/* Mobile slide controls */}
        <div className="flex items-center gap-2 tabular-nums md:hidden">
          <button
            type="button"
            disabled={mobileSlideIndex === 0}
            onClick={() => setMobileSlideIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-600 disabled:opacity-30 dark:text-zinc-300"
            aria-label={t['photography.reader.prevSpread']}
          >
            <RiArrowLeftLine size={15} />
          </button>
          <span className="text-zinc-700 dark:text-zinc-200">
            {padTwo(mobileSlideIndex + 1)} / {padTwo(mobileSlideCount)}
          </span>
          <button
            type="button"
            disabled={mobileSlideIndex >= mobileSlideCount - 1}
            onClick={() => setMobileSlideIndex((prev) => Math.min(mobileSlideCount - 1, prev + 1))}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-zinc-600 disabled:opacity-30 dark:text-zinc-300"
            aria-label={t['photography.reader.nextSpread']}
          >
            <RiArrowRightLine size={15} />
          </button>
        </div>

        <div className="flex-1 text-right tabular-nums">
          {t['photography.reader.selectedPrefix']} {book.photoCount}{' '}
          {t['photography.reader.photosCount']}
        </div>
      </footer>

      {/* Contact Sheet Index Overlay */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-paper/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={t['photography.reader.index']}
        >
          <div className="mx-auto max-w-5xl px-6 py-8 sm:py-12">
            <div className="mb-8 flex items-center justify-between border-b border-line pb-4">
              <div>
                <p
                  className={`font-mono text-[11px] text-ink-tertiary ${
                    lang === 'zh' ? 'tracking-[0.06em]' : 'tracking-[0.08em]'
                  }`}
                >
                  Nº {padTwo(book.issue)} · {book.title}
                </p>
                <h2 className="mt-1 display-md">{t['photography.reader.index']}</h2>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-zinc-200/60 hover:text-ink-strong dark:hover:bg-zinc-800"
                aria-label={t['photography.lightbox.close']}
              >
                <RiCloseLine size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4">
              {book.photos.map((photo, idx) => {
                const isActive = highlightedPhotoIndices.has(idx);
                return (
                  <button
                    key={`${photo.imageSrc}-${idx}`}
                    type="button"
                    onClick={() => {
                      const target = photoToSpreadIndex[idx] ?? 0;
                      setContactOpen(false);
                      goToSpread(target);
                      setMobileSlideIndex(idx + 1);
                    }}
                    className="group cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <div
                      className={`img-edge aspect-[4/3] overflow-hidden bg-zinc-100 transition-transform duration-200 group-hover:-translate-y-0.5 dark:bg-zinc-900 ${
                        isActive ? 'ring-2 ring-accent ring-offset-2 ring-offset-paper' : ''
                      }`}
                    >
                      <img
                        src={photo.imageSrc}
                        srcSet={photo.imageSrcSet}
                        sizes="(min-width: 768px) 22vw, 44vw"
                        alt={photo.title ?? book.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2 font-mono text-[11px]">
                      <span className="truncate text-ink-secondary group-hover:text-accent">
                        {photo.title ?? book.title}
                      </span>
                      <span className="shrink-0 text-ink-tertiary tabular-nums">
                        {padTwo(idx + 1)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Darkroom Lightbox */}
      {lightboxPhotoIndex !== null && (
        <DarkroomLightbox
          photos={book.photos}
          initialIndex={lightboxPhotoIndex}
          bookTitle={book.title}
          bookLocation={book.location}
          lang={lang}
          t={t}
          onClose={() => setLightboxPhotoIndex(null)}
          onActiveIndexChange={handleLightboxPhotoChange}
        />
      )}
    </div>
  );
}
