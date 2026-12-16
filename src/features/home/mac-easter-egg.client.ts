/**
 * Homepage Macintosh 128K desk toy easter egg:
 * - Subtle magnetic pull + 3D tilt on fine pointers
 * - Click plays a synthesized classic F-major startup chime, triggers a CRT
 *   phosphor flash & scanline sweep over the `hello.` screen, and cycles a
 *   Shantell Sans handwritten desk note.
 */
export const MAC_NOTES = [
  'hello, again.',
  'still shipping...',
  '1984 → 2026',
  'cmd + s',
  'one more thing...',
] as const;

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const MAX_PULL_PX = 5;
const MAX_TILT_DEG = 8;
const LERP = 0.16;
const EPS = 0.002;
const BOOT_DURATION_MS = 900;
const NOTE_DURATION_MS = 2400;

let audioCtx: AudioContext | undefined;
let swapWired = false;
const activeCleanups: Array<() => void> = [];

function matchesMedia(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function getNextMacNote(index: number): string {
  const safeIndex = ((index % MAC_NOTES.length) + MAC_NOTES.length) % MAC_NOTES.length;
  return MAC_NOTES[safeIndex];
}

function playMacChime(): void {
  if (typeof window === 'undefined') return;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;

  try {
    audioCtx ??= new Ctor();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const master = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.12, now + 0.015);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    filter.connect(master);
    master.connect(audioCtx.destination);

    // Classic warm F-major chord (F3, C4, A4, F5)
    const chord = [
      { freq: 174.61, type: 'triangle' as const, level: 0.42 },
      { freq: 261.63, type: 'triangle' as const, level: 0.34 },
      { freq: 440.0, type: 'sine' as const, level: 0.28 },
      { freq: 698.46, type: 'sine' as const, level: 0.18 },
    ];

    for (const voice of chord) {
      const osc = audioCtx.createOscillator();
      const voiceGain = audioCtx.createGain();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, now);
      voiceGain.gain.setValueAtTime(voice.level, now);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      osc.stop(now + 1.0);
    }
  } catch {
    // Audio playback can be blocked in headless or restricted contexts; fail quietly.
  }
}

function wireMacToy(toy: HTMLElement): () => void {
  const note = toy.parentElement?.querySelector<HTMLElement>('[data-mac-note]') ?? null;
  const controller = new AbortController();
  const { signal } = controller;

  let noteIndex = 0;
  let bootTimer: number | undefined;
  let noteTimer: number | undefined;
  let raf = 0;

  const cur = { tx: 0, ty: 0, rx: 0, ry: 0 };
  const tgt = { tx: 0, ty: 0, rx: 0, ry: 0 };

  const step = () => {
    raf = 0;
    cur.tx += (tgt.tx - cur.tx) * LERP;
    cur.ty += (tgt.ty - cur.ty) * LERP;
    cur.rx += (tgt.rx - cur.rx) * LERP;
    cur.ry += (tgt.ry - cur.ry) * LERP;

    const settled =
      Math.abs(tgt.tx - cur.tx) < EPS &&
      Math.abs(tgt.ty - cur.ty) < EPS &&
      Math.abs(tgt.rx - cur.rx) < EPS &&
      Math.abs(tgt.ry - cur.ry) < EPS;

    if (settled) {
      Object.assign(cur, tgt);
    }

    if (settled && tgt.tx === 0 && tgt.ty === 0 && tgt.rx === 0 && tgt.ry === 0) {
      toy.style.transform = '';
      return;
    }

    toy.style.transform = `translate3d(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px, 0) perspective(600px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;

    if (!settled && typeof window.requestAnimationFrame === 'function') {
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

  toy.addEventListener(
    'pointermove',
    (event) => {
      if (!matchesMedia(FINE_POINTER) || matchesMedia(REDUCED_MOTION)) return;
      const rect = toy.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const pe = event as PointerEvent;
      const nx = Math.min(Math.max((pe.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(Math.max((pe.clientY - rect.top) / rect.height, 0), 1);

      tgt.tx = (nx - 0.5) * 2 * MAX_PULL_PX;
      tgt.ty = (ny - 0.5) * 2 * MAX_PULL_PX;
      tgt.rx = (0.5 - ny) * 2 * MAX_TILT_DEG;
      tgt.ry = (nx - 0.5) * 2 * MAX_TILT_DEG;
      ensureLoop();
    },
    { signal },
  );

  toy.addEventListener(
    'pointerleave',
    () => {
      Object.assign(tgt, { tx: 0, ty: 0, rx: 0, ry: 0 });
      ensureLoop();
    },
    { signal },
  );

  toy.addEventListener(
    'click',
    () => {
      playMacChime();

      toy.removeAttribute('data-booting');
      // Force reflow when re-clicking rapidly so CSS animations restart cleanly.
      void toy.offsetWidth;
      toy.setAttribute('data-booting', 'true');

      window.clearTimeout(bootTimer);
      bootTimer = window.setTimeout(() => {
        toy.removeAttribute('data-booting');
      }, BOOT_DURATION_MS);

      if (note) {
        note.textContent = getNextMacNote(noteIndex);
        noteIndex += 1;
        note.setAttribute('data-visible', 'true');

        window.clearTimeout(noteTimer);
        noteTimer = window.setTimeout(() => {
          note.setAttribute('data-visible', 'false');
        }, NOTE_DURATION_MS);
      }
    },
    { signal },
  );

  return () => {
    controller.abort();
    window.clearTimeout(bootTimer);
    window.clearTimeout(noteTimer);
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    toy.style.transform = '';
    toy.removeAttribute('data-booting');
    if (note) {
      note.setAttribute('data-visible', 'false');
    }
  };
}

export function teardownMacEasterEgg(): void {
  while (activeCleanups.length > 0) {
    activeCleanups.pop()?.();
  }
}

export function initMacEasterEgg(): void {
  teardownMacEasterEgg();
  if (typeof document === 'undefined') return;

  if (!swapWired) {
    swapWired = true;
    document.addEventListener('astro:before-swap', teardownMacEasterEgg);
  }

  for (const toy of document.querySelectorAll<HTMLElement>('[data-mac-toy]')) {
    activeCleanups.push(wireMacToy(toy));
  }
}
