import { describe, expect, it } from 'bun:test';
import { composeBookSpreads } from '@/features/photography/spread-composer';
import type { PhotographyBookDetail, PhotographyPhotoItem } from '@/types/content';

function makePhoto(
  index: number,
  overrides: Partial<PhotographyPhotoItem> = {},
): PhotographyPhotoItem {
  return {
    title: `Photo ${index}`,
    imageSrc: `https://cdn.ninthbit.org/photography/sample-${index}-w1600.webp`,
    imageOriginalSrc: `https://cdn.ninthbit.org/photography/sample-${index}.jpg`,
    imageWidth: 1600,
    imageHeight: 1067,
    ...overrides,
  };
}

function makeBook(photos: PhotographyPhotoItem[]): PhotographyBookDetail {
  return {
    slug: 'sample-trip',
    issue: 1,
    title: 'Sample Trip',
    dateRangeStart: new Date('2026-10-01T00:00:00Z'),
    dateRangeLabel: '2026.10.01',
    cover: { preset: 'mist' },
    photoCount: photos.length,
    photos,
  };
}

describe('composeBookSpreads', () => {
  it('places the explicit hero photo on the title spread without duplicating it', () => {
    const book = makeBook([
      makePhoto(0, { spread: 'auto' }),
      makePhoto(1, { spread: 'hero' }),
      makePhoto(2, { spread: 'inset' }),
    ]);

    const { spreads, photoToSpreadIndex } = composeBookSpreads(book);

    expect(spreads[0]?.kind).toBe('title');
    expect(spreads[0]?.rightPhoto?.photoIndex).toBe(1);
    expect(photoToSpreadIndex[1]).toBe(0);

    const allPlacedIndices = spreads.flatMap((spread) =>
      [spread.leftPhoto, spread.rightPhoto, spread.panoramicPhoto]
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((item) => item.photoIndex),
    );
    expect(allPlacedIndices.sort((a, b) => a - b)).toEqual([0, 1, 2]);
  });

  it('gives panoramic photos their own full double-page spread', () => {
    const book = makeBook([
      makePhoto(0, { spread: 'hero' }),
      makePhoto(1, { spread: 'panoramic' }),
      makePhoto(2),
    ]);

    const { spreads, photoToSpreadIndex } = composeBookSpreads(book);

    expect(spreads[1]?.kind).toBe('panoramic');
    expect(spreads[1]?.panoramicPhoto?.photoIndex).toBe(1);
    expect(photoToSpreadIndex[1]).toBe(1);
    expect(spreads[2]?.kind).toBe('single-right');
    expect(spreads[2]?.rightPhoto?.photoIndex).toBe(2);
    expect(photoToSpreadIndex[2]).toBe(2);
  });

  it('honors explicit bleed and inset pairing hints', () => {
    const book = makeBook([
      makePhoto(0, { spread: 'hero' }),
      makePhoto(1, { spread: 'bleed' }),
      makePhoto(2, { spread: 'inset' }),
    ]);

    const { spreads, photoToSpreadIndex } = composeBookSpreads(book);

    expect(spreads[1]?.kind).toBe('bleed-left-inset-right');
    expect(spreads[1]?.leftPhoto?.photoIndex).toBe(1);
    expect(spreads[1]?.rightPhoto?.photoIndex).toBe(2);
    expect(photoToSpreadIndex[1]).toBe(1);
    expect(photoToSpreadIndex[2]).toBe(1);
  });

  it('handles an empty photos array by returning a single title spread', () => {
    const book = makeBook([]);
    const { spreads, photoToSpreadIndex } = composeBookSpreads(book);

    expect(spreads).toHaveLength(1);
    expect(spreads[0]?.kind).toBe('title');
    expect(spreads[0]?.rightPhoto).toBeUndefined();
    expect(Object.keys(photoToSpreadIndex)).toHaveLength(0);
  });
});
