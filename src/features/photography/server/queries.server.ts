import { getCollection, type CollectionEntry } from 'astro:content';
import type { Language } from '@/i18n/config';
import { buildPhotographyImageVariants } from '@/features/photography/photography-image-variants';
import type {
  PhotographyBookDetail,
  PhotographyBookSummary,
  PhotographyPhotoItem,
} from '@/types/content';

export type PhotographyEntry = CollectionEntry<'photography'>;

function formatDotDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

function formatDateRangeLabel(start: Date, end?: Date): string {
  const startStr = formatDotDate(start);
  if (!end) return startStr;
  const endStr = formatDotDate(end);
  return startStr === endStr ? startStr : `${startStr} / ${endStr}`;
}

function comparePhotographyBooks(a: PhotographyEntry, b: PhotographyEntry): number {
  const orderA = a.data.order ?? a.data.issue;
  const orderB = b.data.order ?? b.data.issue;
  if (orderA !== orderB) {
    return orderA - orderB;
  }
  if (a.data.issue !== b.data.issue) {
    return a.data.issue - b.data.issue;
  }
  return a.id.localeCompare(b.id);
}

function mapBookPhoto(
  rawPhoto: PhotographyEntry['data']['photos'][number],
  lang: Language,
): PhotographyPhotoItem {
  const rawImageSrc = typeof rawPhoto.image === 'string' ? rawPhoto.image : rawPhoto.image.src;
  const variants = buildPhotographyImageVariants(rawImageSrc);
  const imageWidth = typeof rawPhoto.image === 'string' ? rawPhoto.width : rawPhoto.image.width;
  const imageHeight = typeof rawPhoto.image === 'string' ? rawPhoto.height : rawPhoto.image.height;

  return {
    title: rawPhoto.title?.[lang],
    caption: rawPhoto.caption?.[lang],
    location: rawPhoto.location?.[lang],
    shotDate: rawPhoto.shotDate,
    spread: rawPhoto.spread,
    imageSrc: variants.src,
    imageSrcSet: variants.srcSet,
    imageOriginalSrc: variants.originalSrc,
    imageWidth,
    imageHeight,
    exif: rawPhoto.exif,
  };
}

function mapBookSummary(entry: PhotographyEntry, lang: Language): PhotographyBookSummary {
  const altLang: Language = lang === 'zh' ? 'en' : 'zh';
  const title = entry.data.title[lang];
  const altTitle = entry.data.title[altLang];
  const secondaryTitle = altTitle && altTitle.trim() !== title.trim() ? altTitle : undefined;

  const photos = entry.data.photos;
  const heroPhoto = photos.find((p) => p.spread === 'hero') ?? photos[0];
  const previewRawSrc = heroPhoto
    ? typeof heroPhoto.image === 'string'
      ? heroPhoto.image
      : heroPhoto.image.src
    : undefined;

  return {
    slug: entry.id,
    issue: entry.data.issue,
    title,
    secondaryTitle,
    theme: entry.data.theme?.[lang],
    note: entry.data.note?.[lang],
    location: entry.data.location?.[lang],
    dateRangeStart: entry.data.dateRange.start,
    dateRangeEnd: entry.data.dateRange.end,
    dateRangeLabel: formatDateRangeLabel(entry.data.dateRange.start, entry.data.dateRange.end),
    cover: entry.data.cover,
    photoCount: photos.length,
    previewImageSrc: previewRawSrc ? buildPhotographyImageVariants(previewRawSrc).src : undefined,
  };
}

export async function getPhotographyBooks(lang: Language): Promise<PhotographyBookSummary[]> {
  const entries = (await getCollection('photography')).sort(comparePhotographyBooks);
  return entries.map((entry) => mapBookSummary(entry, lang));
}

export async function getPhotographyBookSlugs(): Promise<string[]> {
  const entries = (await getCollection('photography')).sort(comparePhotographyBooks);
  return entries.map((entry) => entry.id);
}

export async function getPhotographyBookBySlug(
  slug: string,
  lang: Language,
): Promise<PhotographyBookDetail | null> {
  const entries = await getCollection('photography');
  const entry = entries.find((item) => item.id === slug);
  if (!entry) return null;

  return {
    ...mapBookSummary(entry, lang),
    photos: entry.data.photos.map((photo) => mapBookPhoto(photo, lang)),
  };
}
