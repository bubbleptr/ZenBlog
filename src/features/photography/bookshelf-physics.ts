export interface ShelfLayout {
  restRotateY: number;
  restRotateX: number;
  stepX: number;
  stepY: number;
  partX: number;
  activeRotateY: number;
  activeRotateX: number;
  activeLiftY: number;
  activeZ: number;
  activeScale: number;
}

export interface BookPose {
  x: number;
  y: number;
  z: number;
  rotateY: number;
  rotateX: number;
  scale: number;
  zIndex: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Adapt shelf angles and spacing so small sets (2-5 books) still read as an
 * elevated isometric 3D diagonal shelf while larger sets (13-21+) pack densely.
 */
export function computeShelfLayout(count: number): ShelfLayout {
  if (count <= 1) {
    return {
      restRotateY: 48,
      restRotateX: -20,
      stepX: 0,
      stepY: 0,
      partX: 0,
      activeRotateY: 18,
      activeRotateX: -12,
      activeLiftY: -36,
      activeZ: 120,
      activeScale: 1.14,
    };
  }

  const t = Math.min(1, Math.max(0, (count - 2) / 19));

  return {
    restRotateY: lerp(54, 62, t),
    restRotateX: -20,
    stepX: lerp(114, 46, t),
    stepY: lerp(34, 14, t),
    partX: lerp(88, 96, t),
    activeRotateY: 22,
    activeRotateX: -12,
    activeLiftY: -40,
    activeZ: 140,
    activeScale: 1.16,
  };
}

/**
 * Compute target 3D pose for a single book on the diagonal bookshelf.
 */
export function computeBookTargetPose(
  index: number,
  count: number,
  activeIndex: number | null,
  layout: ShelfLayout,
): BookPose {
  const center = (count - 1) / 2;
  const offset = index - center;

  let x = offset * layout.stepX;
  let y = offset * layout.stepY;
  let z = 0;
  let rotateY = layout.restRotateY;
  let rotateX = layout.restRotateX;
  let scale = 1;
  let zIndex = 10 + index;

  if (activeIndex !== null) {
    if (index === activeIndex) {
      y += layout.activeLiftY;
      z = layout.activeZ;
      rotateY = layout.activeRotateY;
      rotateX = layout.activeRotateX;
      scale = layout.activeScale;
      zIndex = 100 + count;
    } else {
      const dir = index < activeIndex ? -1 : 1;
      const dist = Math.abs(index - activeIndex);
      const decay = dist === 1 ? 1 : 1 / (1 + (dist - 1) * 0.65);
      x += dir * layout.partX * decay;
      y += dir * (layout.partX * 0.28) * decay;
    }
  }

  return { x, y, z, rotateY, rotateX, scale, zIndex };
}

/**
 * Frame-rate-independent exponential damping (default tau = 77ms).
 * Clamps dtMs to 64ms so tab backgrounding never causes jumps.
 */
export function stepDampedValue(current: number, target: number, dtMs: number, tauMs = 77): number {
  const clampedDt = Math.min(64, Math.max(0, dtMs));
  const k = 1 - Math.exp(-clampedDt / tauMs);
  const next = current + (target - current) * k;
  return Math.abs(target - next) < 1e-4 ? target : next;
}
