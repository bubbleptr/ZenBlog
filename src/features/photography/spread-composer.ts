import type { PhotographyBookDetail, PhotographyPhotoItem } from '@/types/content';

export interface PhotographySpreadPhoto {
  photo: PhotographyPhotoItem;
  photoIndex: number;
}

export type PhotographySpreadKind =
  | 'title'
  | 'panoramic'
  | 'bleed-left-inset-right'
  | 'inset-left-bleed-right'
  | 'inset-pair'
  | 'single-right';

export interface PhotographySpread {
  index: number;
  leftPageNumber: number;
  rightPageNumber: number;
  kind: PhotographySpreadKind;
  leftPhoto?: PhotographySpreadPhoto;
  rightPhoto?: PhotographySpreadPhoto;
  panoramicPhoto?: PhotographySpreadPhoto;
}

export interface ComposedBookSpreads {
  spreads: PhotographySpread[];
  photoToSpreadIndex: Record<number, number>;
}

function isLandscape(photo: PhotographyPhotoItem): boolean {
  if (!photo.imageWidth || !photo.imageHeight) return true;
  return photo.imageWidth >= photo.imageHeight;
}

/**
 * Compose a photobook's photos into editorial double-page spreads:
 * spread 0 is always the bilingual title spread, followed by rhythmic
 * combinations of panoramic, asymmetric bleed+inset, and inset spreads.
 */
export function composeBookSpreads(book: PhotographyBookDetail): ComposedBookSpreads {
  const indexed = book.photos.map((photo, photoIndex) => ({ photo, photoIndex }));
  const spreads: PhotographySpread[] = [];
  const photoToSpreadIndex: Record<number, number> = {};

  if (indexed.length === 0) {
    spreads.push({
      index: 0,
      leftPageNumber: 1,
      rightPageNumber: 2,
      kind: 'title',
    });
    return { spreads, photoToSpreadIndex };
  }

  let heroIdx = indexed.findIndex((item) => item.photo.spread === 'hero');
  if (heroIdx === -1) {
    heroIdx = 0;
  }

  const heroItem = indexed[heroIdx];
  const remaining = indexed.filter((_, idx) => idx !== heroIdx);

  spreads.push({
    index: 0,
    leftPageNumber: 1,
    rightPageNumber: 2,
    kind: 'title',
    rightPhoto: heroItem,
  });
  photoToSpreadIndex[heroItem.photoIndex] = 0;

  let cursor = 0;
  let rhythmStep = 0;

  while (cursor < remaining.length) {
    const current = remaining[cursor];
    const spreadIndex = spreads.length;
    const leftPageNumber = spreadIndex * 2 + 1;
    const rightPageNumber = leftPageNumber + 1;

    if (current.photo.spread === 'panoramic') {
      spreads.push({
        index: spreadIndex,
        leftPageNumber,
        rightPageNumber,
        kind: 'panoramic',
        panoramicPhoto: current,
      });
      photoToSpreadIndex[current.photoIndex] = spreadIndex;
      cursor += 1;
      continue;
    }

    const next = remaining[cursor + 1];
    if (!next || next.photo.spread === 'panoramic') {
      spreads.push({
        index: spreadIndex,
        leftPageNumber,
        rightPageNumber,
        kind: 'single-right',
        rightPhoto: current,
      });
      photoToSpreadIndex[current.photoIndex] = spreadIndex;
      cursor += 1;
      continue;
    }

    const leftHint = current.photo.spread ?? 'auto';
    const rightHint = next.photo.spread ?? 'auto';
    let kind: PhotographySpreadKind;

    if (leftHint === 'bleed' && rightHint !== 'bleed') {
      kind = 'bleed-left-inset-right';
    } else if (rightHint === 'bleed' && leftHint !== 'bleed') {
      kind = 'inset-left-bleed-right';
    } else if (leftHint === 'inset' && rightHint === 'inset') {
      kind = 'inset-pair';
    } else if (isLandscape(current.photo) && isLandscape(next.photo) && rhythmStep % 3 === 1) {
      kind = 'inset-pair';
    } else {
      kind = rhythmStep % 2 === 0 ? 'bleed-left-inset-right' : 'inset-left-bleed-right';
    }

    spreads.push({
      index: spreadIndex,
      leftPageNumber,
      rightPageNumber,
      kind,
      leftPhoto: current,
      rightPhoto: next,
    });
    photoToSpreadIndex[current.photoIndex] = spreadIndex;
    photoToSpreadIndex[next.photoIndex] = spreadIndex;
    cursor += 2;
    rhythmStep += 1;
  }

  return { spreads, photoToSpreadIndex };
}
