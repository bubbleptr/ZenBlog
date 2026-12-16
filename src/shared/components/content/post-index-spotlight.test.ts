import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import {
  computeCardVelocityTilt,
  mountPostIndexSpotlight,
} from '@/shared/components/content/post-index-spotlight.client';

describe('post index spotlight', () => {
  let dom: Window;
  let root: HTMLElement;

  beforeEach(() => {
    dom = new Window({ url: 'https://example.com/' });
    globalThis.window = dom as unknown as Window & typeof globalThis.window;
    globalThis.document = dom.document;
    globalThis.HTMLElement = dom.HTMLElement;
    globalThis.Element = dom.Element;

    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
    window.matchMedia = ((query: string) => ({
      matches: query.includes('hover: hover'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;

    document.body.innerHTML = `
      <div class="post-index-root" data-post-index>
        <a class="post-row" href="/blog/first/" data-preview-src="/images/first.webp" data-preview-title="First">First</a>
        <a class="post-row" href="/blog/second/" data-preview-src="/images/second.webp" data-preview-title="Second">Second</a>
      </div>
    `;
    root = document.querySelector<HTMLElement>('[data-post-index]')!;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('computeCardVelocityTilt preserves sign and clamps within maxDeg', () => {
    expect(computeCardVelocityTilt(0, 7)).toBe(0);
    expect(computeCardVelocityTilt(10, 7)).toBe(4.5);
    expect(computeCardVelocityTilt(40, 7)).toBe(7);
    expect(computeCardVelocityTilt(-40, 7)).toBe(-7);
  });

  test('shows, swaps, hides, and tears down the floating preview card cleanly', () => {
    const cleanup = mountPostIndexSpotlight(root);
    const rows = root.querySelectorAll<HTMLElement>('.post-row');

    rows[0].dispatchEvent(new dom.Event('pointerenter', { bubbles: true }));
    const card = document.querySelector<HTMLElement>('[data-post-preview-card]');
    expect(card !== null).toBe(true);
    expect(card!.dataset.visible).toBe('true');
    expect(card!.querySelector('img')?.getAttribute('src')).toBe('/images/first.webp');

    rows[1].dispatchEvent(new dom.Event('pointerenter', { bubbles: true }));
    expect(document.querySelectorAll('[data-post-preview-card]')).toHaveLength(1);
    expect(card!.querySelector('img')?.getAttribute('src')).toBe('/images/second.webp');

    root.dispatchEvent(new dom.Event('pointerleave'));
    expect(card!.dataset.visible).toBe('false');

    cleanup?.();
    expect(document.querySelectorAll('[data-post-preview-card]')).toHaveLength(0);
  });
});
