import { describe, expect, it } from 'bun:test';
import {
  computeBookTargetPose,
  computeShelfLayout,
  stepDampedValue,
} from '@/features/photography/bookshelf-physics';

describe('bookshelf physics', () => {
  it('adapts shelf spacing and rotation between small and large collections', () => {
    const small = computeShelfLayout(2);
    const large = computeShelfLayout(21);

    expect(small.stepX).toBeGreaterThan(large.stepX);
    expect(Math.abs(small.restRotateY)).toBeLessThan(Math.abs(large.restRotateY));
    expect(small.restRotateX).toBeLessThanOrEqual(-15);
    expect(small.restRotateY).toBeGreaterThanOrEqual(50);
    expect(small.stepY / small.stepX).toBeGreaterThanOrEqual(0.25);
  });

  it('pulls the active book forward while parting left and right neighbors symmetrically', () => {
    const count = 5;
    const layout = computeShelfLayout(count);
    const restCenter = computeBookTargetPose(2, count, null, layout);
    const activeCenter = computeBookTargetPose(2, count, 2, layout);
    const leftNeighbor = computeBookTargetPose(1, count, 2, layout);
    const rightNeighbor = computeBookTargetPose(3, count, 2, layout);
    const restLeft = computeBookTargetPose(1, count, null, layout);
    const restRight = computeBookTargetPose(3, count, null, layout);

    expect(activeCenter.y).toBeLessThan(restCenter.y);
    expect(activeCenter.z).toBeGreaterThan(restCenter.z);
    expect(activeCenter.scale).toBeGreaterThan(restCenter.scale);
    expect(Math.abs(activeCenter.rotateY)).toBeLessThan(Math.abs(restCenter.rotateY));
    expect(activeCenter.zIndex).toBeGreaterThan(leftNeighbor.zIndex);

    expect(leftNeighbor.x).toBeLessThan(restLeft.x);
    expect(rightNeighbor.x).toBeGreaterThan(restRight.x);
    expect(restLeft.x - leftNeighbor.x).toBeCloseTo(rightNeighbor.x - restRight.x, 4);
  });

  it('converges monotonically with exponential damping and clamps large frame deltas', () => {
    const start = 0;
    const target = 100;

    const after16ms = stepDampedValue(start, target, 16, 77);
    const after32ms = stepDampedValue(after16ms, target, 16, 77);
    expect(after16ms).toBeGreaterThan(start);
    expect(after16ms).toBeLessThan(target);
    expect(after32ms).toBeGreaterThan(after16ms);
    expect(after32ms).toBeLessThan(target);

    const clamped = stepDampedValue(start, target, 5000, 77);
    const atMaxDelta = stepDampedValue(start, target, 64, 77);
    expect(clamped).toBeCloseTo(atMaxDelta, 6);
  });
});
