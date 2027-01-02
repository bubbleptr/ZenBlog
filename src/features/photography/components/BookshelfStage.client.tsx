import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RiArrowLeftLine, RiArrowRightLine } from '@remixicon/react';
import type { Language } from '@/i18n/config';
import type { TranslationDictionary } from '@/shared/i18n/types';
import {
  computeBookTargetPose,
  computeShelfLayout,
  stepDampedValue,
  type BookPose,
} from '@/features/photography/bookshelf-physics';
import { resolveCoverStyle } from '@/features/photography/cover-presets';
import type { PhotographyBookSummary } from '@/types/content';
import '@/features/photography/styles/photography.css';

interface BookshelfStageProps {
  books: PhotographyBookSummary[];
  bookBaseHref: string;
  lang: Language;
  t: TranslationDictionary;
}

type ShelfViewMode = 'shelf' | 'catalog';

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function PublicationMark({ className = '' }: { className?: string }) {
  return (
    <svg
      width="18"
      height="14"
      viewBox="0 0 18 14"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="0" y="1" width="2" height="12" fill="currentColor" opacity="0.9" />
      <rect x="5" y="0" width="1.5" height="14" fill="currentColor" opacity="0.65" />
      <rect x="9.5" y="2" width="1.5" height="10" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

function getBookHref(bookBaseHref: string, slug: string): string {
  const trimmed = bookBaseHref.replace(/\/+$/, '');
  return `${trimmed}/${slug}/`;
}

export default function BookshelfStage({ books, bookBaseHref, lang, t }: BookshelfStageProps) {
  const [viewMode, setViewMode] = useState<ShelfViewMode>('shelf');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const layout = useMemo(() => computeShelfLayout(books.length), [books.length]);
  const bookRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const posesRef = useRef<BookPose[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const activeBook = activeIndex !== null ? books[activeIndex] : (books[focusedIndex] ?? books[0]);

  const yearSpan = useMemo(() => {
    if (books.length === 0) return '';
    const years = books.map((book) => new Date(book.dateRangeStart).getUTCFullYear());
    const min = Math.min(...years);
    const max = Math.max(...years);
    return min === max ? String(min) : `${min}–${max}`;
  }, [books]);

  const applyPoseToNode = useCallback((node: HTMLAnchorElement | null, pose: BookPose) => {
    if (!node) return;
    node.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, ${pose.z.toFixed(2)}px) rotateX(${pose.rotateX.toFixed(2)}deg) rotateY(${pose.rotateY.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
    node.style.zIndex = String(pose.zIndex);
  }, []);

  // Initialize resting poses cleanly when book count changes
  useEffect(() => {
    posesRef.current = books.map((_, idx) =>
      computeBookTargetPose(idx, books.length, null, layout),
    );
    books.forEach((_, idx) => {
      const pose = posesRef.current[idx];
      if (pose) applyPoseToNode(bookRefs.current[idx] ?? null, pose);
    });
  }, [applyPoseToNode, books, layout]);

  // Frame-rate-independent exponential damping loop (tau = 77ms)
  useEffect(() => {
    if (viewMode !== 'shelf' || books.length === 0) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      books.forEach((_, idx) => {
        const target = computeBookTargetPose(idx, books.length, activeIndex, layout);
        posesRef.current[idx] = target;
        applyPoseToNode(bookRefs.current[idx] ?? null, target);
      });
      return;
    }

    lastFrameRef.current = null;

    const tick = (now: number) => {
      const prevTime = lastFrameRef.current ?? now;
      const dtMs = now - prevTime;
      lastFrameRef.current = now;

      let settled = true;

      for (let i = 0; i < books.length; i += 1) {
        const target = computeBookTargetPose(i, books.length, activeIndex, layout);
        const current = posesRef.current[i] ?? target;

        const next: BookPose = {
          x: stepDampedValue(current.x, target.x, dtMs),
          y: stepDampedValue(current.y, target.y, dtMs),
          z: stepDampedValue(current.z, target.z, dtMs),
          rotateY: stepDampedValue(current.rotateY, target.rotateY, dtMs),
          rotateX: stepDampedValue(current.rotateX, target.rotateX, dtMs),
          scale: stepDampedValue(current.scale, target.scale, dtMs),
          zIndex: target.zIndex,
        };

        posesRef.current[i] = next;
        applyPoseToNode(bookRefs.current[i] ?? null, next);

        if (
          Math.abs(next.x - target.x) > 0.02 ||
          Math.abs(next.y - target.y) > 0.02 ||
          Math.abs(next.z - target.z) > 0.02 ||
          Math.abs(next.rotateY - target.rotateY) > 0.02 ||
          Math.abs(next.rotateX - target.rotateX) > 0.02 ||
          Math.abs(next.scale - target.scale) > 0.0005
        ) {
          settled = false;
        }
      }

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeIndex, applyPoseToNode, books, layout, viewMode]);

  const stepFocus = useCallback(
    (delta: -1 | 1) => {
      if (books.length === 0) return;
      const base = activeIndex ?? focusedIndex;
      const next = (base + delta + books.length) % books.length;
      setFocusedIndex(next);
      setActiveIndex(next);
    },
    [activeIndex, books.length, focusedIndex],
  );

  useEffect(() => {
    if (viewMode !== 'shelf' || books.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepFocus(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepFocus(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [books.length, stepFocus, viewMode]);

  if (books.length === 0) {
    return (
      <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center px-6">
        <p className="font-mono text-sm text-ink-tertiary">{t['photography.empty']}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] w-full flex-col justify-between bg-paper px-6 py-6 sm:px-[3.4vw] sm:py-8">
      {/* Top editorial edge bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-ink-strong">
          <PublicationMark className="text-ink-secondary" />
          <h1 className="display-lg">{lang === 'zh' ? '摄影集' : 'Photography'}</h1>
        </div>

        <div className="hidden items-center gap-5 md:flex" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'shelf'}
            onClick={() => setViewMode('shelf')}
            className={`min-h-11 cursor-pointer border-0 bg-transparent px-1 font-mono text-xs tracking-[0.06em] transition-colors ${
              viewMode === 'shelf'
                ? 'text-ink-strong underline decoration-[1.5px] underline-offset-[0.45em] [text-decoration-skip-ink:auto]'
                : 'text-ink-tertiary hover:text-ink-secondary'
            }`}
          >
            {t['photography.view.shelf']}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'catalog'}
            onClick={() => setViewMode('catalog')}
            className={`min-h-11 cursor-pointer border-0 bg-transparent px-1 font-mono text-xs tracking-[0.06em] transition-colors ${
              viewMode === 'catalog'
                ? 'text-ink-strong underline decoration-[1.5px] underline-offset-[0.45em] [text-decoration-skip-ink:auto]'
                : 'text-ink-tertiary hover:text-ink-secondary'
            }`}
          >
            {t['photography.view.catalog']}
          </button>
        </div>
      </div>

      {/* Desktop 3D Diagonal Bookshelf View */}
      {viewMode === 'shelf' && (
        <div
          className="relative hidden min-h-[440px] flex-1 items-center justify-center overflow-visible md:flex"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <div className="relative flex h-[400px] w-full max-w-6xl items-center justify-center">
            {/* Decoupled static hitboxes so hovering spines never jitters as books animate */}
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
              {books.map((book, idx) => {
                const restPose = computeBookTargetPose(idx, books.length, null, layout);
                const hitWidth = Math.max(44, Math.min(132, layout.stepX || 120));
                return (
                  <div
                    key={`hit-${book.slug}`}
                    className="pointer-events-auto absolute h-[320px] cursor-pointer"
                    style={{
                      width: `${hitWidth}px`,
                      transform: `translate3d(${restPose.x}px, ${restPose.y}px, 0)`,
                      zIndex: 10 + idx,
                    }}
                    onMouseEnter={() => {
                      setActiveIndex(idx);
                      setFocusedIndex(idx);
                    }}
                    onClick={() => {
                      const anchor = bookRefs.current[idx];
                      if (anchor) {
                        anchor.click();
                      } else {
                        window.location.href = getBookHref(bookBaseHref, book.slug);
                      }
                    }}
                  />
                );
              })}
            </div>

            {/* Direct perspective parent wrapping 3D photobook cuboids */}
            <div className="photo-shelf-canvas relative flex h-full w-full items-center justify-center">
              {books.map((book, idx) => {
                const coverStyle = resolveCoverStyle(book.cover);
                const isTopLight = coverStyle.topInk === 'light';
                const isBottomLight = coverStyle.bottomInk === 'light';
                const inkPrimary = isTopLight ? 'text-white/95' : 'text-zinc-900/90';
                const inkSecondary = isTopLight ? 'text-white/75' : 'text-zinc-700/80';
                const inkBottomMuted = isBottomLight ? 'text-white/75' : 'text-zinc-700/80';
                const inkBottomSecondary = isBottomLight ? 'text-white/85' : 'text-zinc-800/85';
                const href = getBookHref(bookBaseHref, book.slug);

                return (
                  <a
                    key={book.slug}
                    ref={(el) => {
                      bookRefs.current[idx] = el;
                    }}
                    href={href}
                    onFocus={() => {
                      setActiveIndex(idx);
                      setFocusedIndex(idx);
                    }}
                    onBlur={() => setActiveIndex(null)}
                    className="photo-book-3d absolute block no-underline focus-ring"
                    aria-label={`Nº ${padTwo(book.issue)} ${book.title}`}
                  >
                    <div
                      className="photo-book-back"
                      style={{ backgroundColor: coverStyle.spineColor }}
                      aria-hidden="true"
                    />
                    <div className="photo-book-top" aria-hidden="true" />
                    <div
                      className="photo-book-thickness"
                      style={{ backgroundColor: coverStyle.spineColor }}
                      aria-hidden="true"
                    />
                    <div className="photo-book-pages" aria-hidden="true" />

                    <div
                      className="photo-book-cover flex flex-col justify-between p-5"
                      style={{ background: coverStyle.background }}
                    >
                      {/* Top cover mark & issue */}
                      <div className="relative z-10 flex items-center justify-between">
                        <PublicationMark className={inkSecondary} />
                        <span className={`font-display text-xs italic ${inkSecondary}`}>
                          Nº {padTwo(book.issue)}
                        </span>
                      </div>

                      {/* Upper-left editorial title block */}
                      <div className="relative z-10 mt-5 mb-auto">
                        <h2
                          className={`font-display text-[1.7rem] font-normal leading-[1.08] tracking-[-0.02em] text-balance ${inkPrimary}`}
                        >
                          {book.title}
                        </h2>
                        {book.secondaryTitle && (
                          <p className={`mt-1.5 text-xs tracking-[0.04em] ${inkSecondary}`}>
                            {book.secondaryTitle}
                          </p>
                        )}
                      </div>

                      {/* Bottom cover corners */}
                      <div className="relative z-10 flex items-end justify-between gap-2 pt-4">
                        <span
                          className={`font-mono text-[11px] tracking-[0.04em] tabular-nums ${inkBottomMuted}`}
                        >
                          {book.dateRangeLabel}
                        </span>
                        {book.theme && (
                          <span className={`truncate text-right text-[11px] ${inkBottomSecondary}`}>
                            {book.theme}
                          </span>
                        )}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Catalog View (always visible on mobile, selectable on desktop) */}
      <div className={`${viewMode === 'catalog' ? 'block' : 'block md:hidden'} my-auto py-8`}>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const coverStyle = resolveCoverStyle(book.cover);
            const isTopLight = coverStyle.topInk === 'light';
            const isBottomLight = coverStyle.bottomInk === 'light';
            const inkPrimary = isTopLight ? 'text-white/95' : 'text-zinc-900/90';
            const inkSecondary = isTopLight ? 'text-white/75' : 'text-zinc-700/80';
            const inkBottom = isBottomLight ? 'text-white/80' : 'text-zinc-700/80';
            const href = getBookHref(bookBaseHref, book.slug);

            return (
              <a
                key={book.slug}
                href={href}
                className="group flex items-stretch gap-5 no-underline focus-ring"
              >
                <div
                  className="photo-book-cover relative flex aspect-[200/260] w-24 shrink-0 flex-col justify-between p-3 transition-transform duration-200 group-hover:-translate-y-1 sm:w-28"
                  style={{ background: coverStyle.background }}
                >
                  <div className="relative z-10 flex items-center justify-between">
                    <PublicationMark className={`origin-left scale-75 ${inkSecondary}`} />
                    <span className={`font-display text-[10px] italic ${inkSecondary}`}>
                      Nº {padTwo(book.issue)}
                    </span>
                  </div>
                  <div className="relative z-10 my-auto">
                    <p className={`font-display text-sm leading-tight ${inkPrimary}`}>
                      {book.title}
                    </p>
                  </div>
                  <span className={`relative z-10 font-mono text-[9px] tabular-nums ${inkBottom}`}>
                    {book.dateRangeLabel.split(' ')[0]}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink-tertiary">
                        Nº {padTwo(book.issue)}
                      </span>
                      <span className="font-mono text-[11px] text-ink-tertiary tabular-nums">
                        {book.photoCount} {t['photography.reader.photosCount']}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-xl leading-[1.25] tracking-[-0.01em] text-balance text-ink-strong transition-colors group-hover:text-accent">
                      {book.title}
                    </h2>
                    {book.secondaryTitle && (
                      <p className="mt-0.5 text-xs text-ink-secondary">{book.secondaryTitle}</p>
                    )}
                    {book.theme && (
                      <p className="mt-2.5 text-xs text-pretty text-ink-secondary">{book.theme}</p>
                    )}
                  </div>

                  <p className="mt-3 font-mono text-[11px] text-ink-tertiary tabular-nums">
                    {book.dateRangeLabel}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Bottom edge metadata & pagination */}
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          {activeIndex !== null && activeBook ? (
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-ink-strong">
                {activeBook.title}
                {activeBook.theme ? (
                  <span className="ml-2 font-normal text-ink-secondary">/ {activeBook.theme}</span>
                ) : null}
              </p>
              <p className="font-mono text-[11px] text-ink-tertiary tabular-nums">
                {activeBook.dateRangeLabel}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-sm text-pretty text-ink-secondary">{t['photography.subtitle']}</p>
              {yearSpan && (
                <p className="font-mono text-[11px] text-ink-tertiary tabular-nums">{yearSpan}</p>
              )}
            </div>
          )}
        </div>

        <div className="hidden items-center gap-2 font-mono text-xs text-ink-secondary tabular-nums md:flex">
          <button
            type="button"
            onClick={() => stepFocus(-1)}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:text-accent"
            aria-label={t['photography.lightbox.prev']}
          >
            <RiArrowLeftLine size={15} />
          </button>
          <span className="text-ink-strong">
            {padTwo((activeIndex ?? focusedIndex) + 1)} / {padTwo(books.length)}
          </span>
          <button
            type="button"
            onClick={() => stepFocus(1)}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:text-accent"
            aria-label={t['photography.lightbox.next']}
          >
            <RiArrowRightLine size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
