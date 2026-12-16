/**
 * Project deck interaction:
 * - Resting fan: hovering a card spreads neighbors outward (Gaussian decay)
 *   and drives rAF-interpolated 3D physical tilt.
 * - First click lifts a card via FLIP to the stage anchor while the rest retreat
 *   and the viewport centers the arrangement; lifted cards tilt up to ±7deg.
 * - Second click (or narrow tap) sets up a cross-page shared-element View
 *   Transition (`project-hero-active`) into `/projects/#<slug>`.
 */
export interface InitProjectDecksOptions {
  navigate?: (href: string) => void;
}

export interface NeighborSpread {
  pushX: number;
  pushRot: number;
}

const LIFT_SCALE = 1.35;
const NARROW = '(max-width: 720px)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

const MAX_SPREAD_X = 34;
const MAX_SPREAD_ROT = 2.6;
const SPREAD_DECAY = 0.45;

const REST_TILT_DEG = 4.5;
const LIFT_TILT_DEG = 7;
const MAX_SHADOW_OFFSET_PX = 10;
const TILT_LERP = 0.16;
const TILT_EPS = 0.002;
const HERO_TRANSITION_NAME = 'project-hero-active';

let pendingProjectHeroSlug: string | null = null;
let swapListenerWired = false;

function matchesMedia(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function computeNeighborSpread(index: number, hoveredIndex: number | null): NeighborSpread {
  if (hoveredIndex === null || index === hoveredIndex) {
    return { pushX: 0, pushRot: 0 };
  }

  const diff = index - hoveredIndex;
  const dist = Math.abs(diff);
  const sign = Math.sign(diff);
  const decay = Math.pow(SPREAD_DECAY, dist - 1);

  return {
    pushX: Number((sign * MAX_SPREAD_X * decay).toFixed(2)),
    pushRot: Number((sign * MAX_SPREAD_ROT * decay).toFixed(2)),
  };
}

export function prepareProjectHeroTransition(newDocument: Document, slug: string): void {
  const target = newDocument.querySelector<HTMLElement>(`[data-project-hero="${slug}"]`);
  if (target) {
    target.style.viewTransitionName = HERO_TRANSITION_NAME;
  }
}

function clearLingeringHeroNames(): void {
  if (typeof document === 'undefined') return;
  for (const el of document.querySelectorAll<HTMLElement>('[data-project-hero], .deck-cover')) {
    if (el.style.viewTransitionName === HERO_TRANSITION_NAME) {
      el.style.viewTransitionName = '';
    }
  }
}

function wireProjectHeroSwapListener(): void {
  if (swapListenerWired || typeof document === 'undefined') return;
  swapListenerWired = true;

  document.addEventListener('astro:before-swap', (event) => {
    const slug = pendingProjectHeroSlug;
    pendingProjectHeroSlug = null;
    if (!slug) return;
    const swapEvent = event as Event & { newDocument?: Document };
    if (swapEvent.newDocument) {
      prepareProjectHeroTransition(swapEvent.newDocument, slug);
    }
  });

  document.addEventListener('astro:page-load', () => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => clearLingeringHeroNames());
    } else {
      clearLingeringHeroNames();
    }
  });
}

function attachCardTilt(li: HTMLElement, card: HTMLElement) {
  const inner = card.querySelector<HTMLElement>('.deck-card-inner');
  if (!inner) {
    return { resetImmediate: () => {} };
  }

  let raf = 0;
  const cur = { rx: 0, ry: 0, sx: 0, sy: 0 };
  const tgt = { rx: 0, ry: 0, sx: 0, sy: 0 };

  const clearStyles = () => {
    inner.style.transform = '';
    inner.style.removeProperty('--sx');
    inner.style.removeProperty('--sy');
  };

  const step = () => {
    raf = 0;
    cur.rx += (tgt.rx - cur.rx) * TILT_LERP;
    cur.ry += (tgt.ry - cur.ry) * TILT_LERP;
    cur.sx += (tgt.sx - cur.sx) * TILT_LERP;
    cur.sy += (tgt.sy - cur.sy) * TILT_LERP;

    const settled =
      Math.abs(tgt.rx - cur.rx) < TILT_EPS &&
      Math.abs(tgt.ry - cur.ry) < TILT_EPS &&
      Math.abs(tgt.sx - cur.sx) < TILT_EPS &&
      Math.abs(tgt.sy - cur.sy) < TILT_EPS;

    if (settled) {
      Object.assign(cur, tgt);
    }

    if (settled && tgt.rx === 0 && tgt.ry === 0 && tgt.sx === 0 && tgt.sy === 0) {
      clearStyles();
      return;
    }

    inner.style.transform = `perspective(900px) rotateX(${cur.rx.toFixed(3)}deg) rotateY(${cur.ry.toFixed(3)}deg)`;
    inner.style.setProperty('--sx', `${cur.sx.toFixed(2)}px`);
    inner.style.setProperty('--sy', `${cur.sy.toFixed(2)}px`);

    if (!settled) {
      raf = window.requestAnimationFrame(step);
    }
  };

  const ensureLoop = () => {
    if (
      !raf &&
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function'
    ) {
      raf = window.requestAnimationFrame(step);
    }
  };

  const resetImmediate = () => {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    Object.assign(tgt, { rx: 0, ry: 0, sx: 0, sy: 0 });
    Object.assign(cur, tgt);
    clearStyles();
  };

  card.addEventListener('pointermove', (event) => {
    if (!matchesMedia(FINE_POINTER) || matchesMedia(REDUCED_MOTION)) return;
    const rect = card.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const ny = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
    const maxTilt = li.hasAttribute('data-open') ? LIFT_TILT_DEG : REST_TILT_DEG;

    tgt.rx = (0.5 - ny) * 2 * maxTilt;
    tgt.ry = (nx - 0.5) * 2 * maxTilt;
    tgt.sx = (0.5 - nx) * 2 * MAX_SHADOW_OFFSET_PX;
    tgt.sy = (0.5 - ny) * 2 * MAX_SHADOW_OFFSET_PX;
    ensureLoop();
  });

  card.addEventListener('pointerleave', () => {
    Object.assign(tgt, { rx: 0, ry: 0, sx: 0, sy: 0 });
    ensureLoop();
  });

  return { resetImmediate };
}

function wireDeck(stage: HTMLElement, options?: InitProjectDecksOptions) {
  if (stage.dataset.deckReady === 'true') return;
  stage.dataset.deckReady = 'true';

  const deck = stage.querySelector<HTMLElement>('.deck');
  const anchor = stage.querySelector<HTMLElement>('.deck-anchor');
  const items = Array.from(stage.querySelectorAll<HTMLElement>('.deck-item'));
  if (!anchor || items.length === 0) return;

  const tiltControllers = new Map<HTMLElement, ReturnType<typeof attachCardTilt>>();

  let savedScrollY: number | null = null;
  let userScrolled = false;
  let scrollRaf = 0;
  const noteUserScroll = () => {
    userScrolled = true;
  };

  const scrollBehavior = (): ScrollBehavior => (matchesMedia(REDUCED_MOTION) ? 'auto' : 'smooth');

  const applyNeighborSpread = (hoveredIndex: number | null) => {
    const active =
      hoveredIndex !== null &&
      !stage.hasAttribute('data-open') &&
      matchesMedia(FINE_POINTER) &&
      !matchesMedia(REDUCED_MOTION);

    if (deck) {
      if (active) deck.setAttribute('data-has-hover', '');
      else deck.removeAttribute('data-has-hover');
    }

    items.forEach((li, index) => {
      if (!active) {
        li.removeAttribute('data-hovered');
        li.style.removeProperty('--push-x');
        li.style.removeProperty('--push-rot');
        return;
      }

      if (index === hoveredIndex) li.setAttribute('data-hovered', '');
      else li.removeAttribute('data-hovered');

      const { pushX, pushRot } = computeNeighborSpread(index, hoveredIndex);
      li.style.setProperty('--push-x', `${pushX}px`);
      li.style.setProperty('--push-rot', `${pushRot}deg`);
    });
  };

  // Glide frame by frame rather than with one native smooth scroll: the stage
  // keeps growing for ~320ms (the retreat padding transition), and a native
  // smooth scroll that runs into the still-short scroll extent terminates
  // early. Each frame clamps to the current extent, so the glide follows the
  // layout as it grows — one continuous motion. Aborts on manual scrolling.
  const glideScrollTo = (target: number) => {
    if (matchesMedia(REDUCED_MOTION)) {
      window.scrollTo({ top: target, behavior: 'instant' });
      return;
    }
    window.cancelAnimationFrame(scrollRaf);
    const start = window.scrollY;
    const delta = target - start;
    const t0 = window.performance.now();
    const DURATION = 480;
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const step = (now: number) => {
      if (userScrolled) return;
      const t = Math.min((now - t0) / DURATION, 1);
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.min(start + delta * easeInOut(t), max), behavior: 'instant' });
      if (t < 1) scrollRaf = window.requestAnimationFrame(step);
    };
    scrollRaf = window.requestAnimationFrame(step);
  };

  const close = (restoreScroll = true) => {
    applyNeighborSpread(null);
    stage.removeAttribute('data-open');
    for (const li of items) {
      li.removeAttribute('data-open');
      li.querySelector('.deck-card')?.setAttribute('aria-expanded', 'false');
      tiltControllers.get(li)?.resetImmediate();
    }
    if (!restoreScroll) return;
    window.cancelAnimationFrame(scrollRaf);
    window.removeEventListener('wheel', noteUserScroll);
    window.removeEventListener('touchmove', noteUserScroll);
    if (savedScrollY !== null && !userScrolled) {
      window.scrollTo({ top: savedScrollY, behavior: scrollBehavior() });
    }
    savedScrollY = null;
    userScrolled = false;
  };

  const open = (li: HTMLElement, card: HTMLElement) => {
    const wasOpen = stage.hasAttribute('data-open');
    close(false);
    // FLIP: the li is never transformed, so its rect is the card's
    // untransformed slot even mid-transition; aim the card's top edge at the anchor.
    const from = li.getBoundingClientRect();
    const to = anchor.getBoundingClientRect();
    card.style.setProperty('--lx', `${to.left - (from.width * LIFT_SCALE) / 2 - from.left}px`);
    card.style.setProperty('--ly', `${to.top - from.top}px`);
    stage.setAttribute('data-open', '');
    li.setAttribute('data-open', '');
    card.setAttribute('aria-expanded', 'true');

    // The open composition spans the stage top (where the lifted card lands)
    // down to the stage bottom plus --retreat of growing padding. Scroll so
    // that span ends up vertically centred in the viewport.
    const y0 = window.scrollY;
    if (!wasOpen) {
      savedScrollY = y0;
      userScrolled = false;
      window.addEventListener('wheel', noteUserScroll, { passive: true });
      window.addEventListener('touchmove', noteUserScroll, { passive: true });
    }
    const computed = window.getComputedStyle(stage);
    const retreat = parseFloat(computed.getPropertyValue('--retreat')) || 0;
    const pad = parseFloat(computed.paddingBottom) || 0;
    const stageRect = stage.getBoundingClientRect();
    const top = stageRect.top + y0;
    const bottom = stageRect.bottom + y0 - pad + retreat;
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - pad + retreat - window.innerHeight,
    );
    const target = Math.min(Math.max((top + bottom - window.innerHeight) / 2, 0), maxScroll);
    if (Math.abs(target - y0) > 24) glideScrollTo(target);
  };

  items.forEach((li, index) => {
    const card = li.querySelector<HTMLElement>('.deck-card');
    if (!card) return;

    const tilt = attachCardTilt(li, card);
    tiltControllers.set(li, tilt);

    li.addEventListener('pointerenter', () => applyNeighborSpread(index));
    li.addEventListener('focusin', () => applyNeighborSpread(index));

    card.addEventListener('click', () => {
      if (matchesMedia(NARROW) || li.hasAttribute('data-open')) {
        tilt.resetImmediate();
        const href = card.dataset.href;
        const slug = card.dataset.slug;
        const cover = card.querySelector<HTMLElement>('.deck-cover');
        if (slug && cover && !matchesMedia(REDUCED_MOTION)) {
          cover.style.viewTransitionName = HERO_TRANSITION_NAME;
          pendingProjectHeroSlug = slug;
        }
        if (href) {
          if (options?.navigate) {
            options.navigate(href);
          } else {
            window.location.href = href;
          }
        }
        return;
      }
      open(li, card);
    });
  });

  if (deck) {
    deck.addEventListener('pointerleave', () => applyNeighborSpread(null));
    deck.addEventListener('focusout', (event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      if (!next || !deck.contains(next)) {
        applyNeighborSpread(null);
      }
    });
  }

  stage.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('.deck-card')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    else if (stage.hasAttribute('data-open') && SCROLL_KEYS.has(e.key)) noteUserScroll();
  });
}

export function initProjectDecks(options?: InitProjectDecksOptions) {
  wireProjectHeroSwapListener();
  for (const stage of document.querySelectorAll<HTMLElement>('[data-project-deck]')) {
    wireDeck(stage, options);
  }
}
