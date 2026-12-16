/**
 * Desktop floating Morandi cover preview for PostIndex rows:
 * follows the pointer with rAF-smoothed lag, velocity-coupled tilt, and
 * viewport clamping; cleans up cleanly across Astro View Transitions.
 */
const CARD_WIDTH = 220;
const CARD_HEIGHT = 138;
const VIEWPORT_MARGIN = 16;
const LERP = 0.18;
const MAX_TILT_DEG = 7;

const activeCleanups: Array<() => void> = [];
let swapCleanupWired = false;

function matchesMedia(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function computeCardVelocityTilt(vx: number, maxDeg = MAX_TILT_DEG): number {
  const raw = vx * 0.45;
  return Math.max(-maxDeg, Math.min(maxDeg, raw));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function mountPostIndexSpotlight(root: HTMLElement): (() => void) | undefined {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    window.innerWidth < 1024 ||
    !matchesMedia('(hover: hover) and (pointer: fine)') ||
    matchesMedia('(prefers-reduced-motion: reduce)')
  ) {
    return undefined;
  }

  const rows = Array.from(root.querySelectorAll<HTMLElement>('.post-row[data-preview-src]'));
  if (rows.length === 0) {
    return undefined;
  }

  const card = document.createElement('div');
  card.setAttribute('data-post-preview-card', '');
  card.setAttribute('data-visible', 'false');
  card.setAttribute('aria-hidden', 'true');
  card.className = 'post-preview-floating-card';

  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.className = 'post-preview-floating-image';
  card.appendChild(img);
  document.body.appendChild(card);

  const preloaded = new Set<string>();
  const preload = (src: string) => {
    if (!src || preloaded.has(src) || typeof window.Image === 'undefined') return;
    preloaded.add(src);
    const loader = new window.Image();
    loader.src = src;
  };

  let visible = false;
  let hasPosition = false;
  let raf = 0;
  let curX = 0;
  let curY = 0;
  let curRot = 0;
  let targetX = 0;
  let targetY = 0;
  let targetRot = 0;
  let lastPointerX: number | null = null;
  let activeRowRight: number | null = null;

  const updateTargetFromPointer = (clientX: number, clientY: number) => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const fitsRightMargin =
      activeRowRight !== null && activeRowRight + 28 + CARD_WIDTH + VIEWPORT_MARGIN <= vw;

    if (fitsRightMargin && activeRowRight !== null) {
      const parallaxX = (clientX / vw - 0.5) * 18;
      targetX = clamp(
        activeRowRight + 28 + parallaxX,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, vw - CARD_WIDTH - VIEWPORT_MARGIN),
      );
      targetY = clamp(
        clientY - CARD_HEIGHT * 0.5,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, vh - CARD_HEIGHT - VIEWPORT_MARGIN),
      );
    } else {
      targetX = clamp(
        clientX + 28,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, vw - CARD_WIDTH - VIEWPORT_MARGIN),
      );
      targetY = clamp(
        clientY + 24,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, vh - CARD_HEIGHT - VIEWPORT_MARGIN),
      );
    }

    if (!hasPosition) {
      curX = targetX;
      curY = targetY;
      hasPosition = true;
    }

    if (lastPointerX !== null) {
      targetRot = computeCardVelocityTilt(clientX - lastPointerX, MAX_TILT_DEG);
    }
    lastPointerX = clientX;
  };

  const render = () => {
    raf = 0;
    curX += (targetX - curX) * LERP;
    curY += (targetY - curY) * LERP;
    curRot += (targetRot - curRot) * LERP;
    targetRot *= 0.86;

    const scale = visible ? 1 : 0.94;
    card.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${curRot.toFixed(2)}deg) scale(${scale})`;

    const moving =
      Math.abs(targetX - curX) > 0.2 ||
      Math.abs(targetY - curY) > 0.2 ||
      Math.abs(curRot) > 0.05 ||
      Math.abs(targetRot) > 0.05;

    if (visible && moving && typeof window.requestAnimationFrame === 'function') {
      raf = window.requestAnimationFrame(render);
    }
  };

  const ensureLoop = () => {
    if (!raf && typeof window.requestAnimationFrame === 'function') {
      raf = window.requestAnimationFrame(render);
    }
  };

  const controller = new AbortController();
  const { signal } = controller;

  rows.forEach((row, index) => {
    row.addEventListener(
      'pointerenter',
      (event) => {
        const src = row.dataset.previewSrc;
        if (!src) return;
        if (img.getAttribute('src') !== src) {
          img.setAttribute('src', src);
        }

        const nextSrc = rows[index + 1]?.dataset.previewSrc;
        if (nextSrc) preload(nextSrc);

        const pe = event as PointerEvent;
        const rowRect = row.getBoundingClientRect();
        activeRowRight = rowRect.width > 0 ? rowRect.right : null;
        if (
          typeof pe.clientX === 'number' &&
          typeof pe.clientY === 'number' &&
          (pe.clientX !== 0 || pe.clientY !== 0)
        ) {
          updateTargetFromPointer(pe.clientX, pe.clientY);
        }

        visible = true;
        card.dataset.visible = 'true';
        card.style.opacity = '1';
        ensureLoop();
      },
      { signal },
    );
  });

  root.addEventListener(
    'pointermove',
    (event) => {
      if (!visible) return;
      const pe = event as PointerEvent;
      updateTargetFromPointer(pe.clientX, pe.clientY);
      ensureLoop();
    },
    { signal },
  );

  root.addEventListener(
    'pointerleave',
    () => {
      visible = false;
      hasPosition = false;
      lastPointerX = null;
      activeRowRight = null;
      targetRot = 0;
      card.dataset.visible = 'false';
      card.style.opacity = '0';
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      card.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(0deg) scale(0.94)`;
    },
    { signal },
  );

  return () => {
    controller.abort();
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    card.remove();
  };
}

export function teardownPostIndexSpotlights(): void {
  while (activeCleanups.length > 0) {
    activeCleanups.pop()?.();
  }
}

export function initPostIndexSpotlights(): void {
  teardownPostIndexSpotlights();

  if (typeof document === 'undefined') return;

  if (!swapCleanupWired) {
    swapCleanupWired = true;
    document.addEventListener('astro:before-swap', teardownPostIndexSpotlights);
  }

  for (const root of document.querySelectorAll<HTMLElement>('[data-post-index]')) {
    const cleanup = mountPostIndexSpotlight(root);
    if (cleanup) {
      activeCleanups.push(cleanup);
    }
  }
}
