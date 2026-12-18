import type { ImageMetadata } from 'astro';

export interface BlogAuthor {
  name: string;
  title?: string;
  avatar?: string;
}

export interface BlogListItem {
  slug: string;
  /* Unified (cross-language) list fields: the row's target URL — which may
     point into the other language tree — and every language the post
     exists in. Absent on single-language lists. */
  url?: string;
  languages?: ('en' | 'zh')[];
  data: {
    title: string;
    description: string;
    pubDate: Date;
    heroImage?: ImageMetadata | '';
    author?: BlogAuthor;
    authorName: string;
    tags?: string[];
    showOnHome?: boolean;
  };
}

export interface ProjectListItem {
  slug: string;
  data: {
    title: string;
    description: string;
    content: string;
    heroImage?: string;
    stack: string[];
    github?: string;
    demo?: string;
    status?: 'building' | 'shipped';
    cover?: CoverColor;
  };
}

export type CoverColor = 'vermilion' | 'ochre' | 'gamboge' | 'indigo' | 'dai';

export interface PhotoExif {
  brand?: string;
  model?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: number;
}

export type PhotographyCoverPreset =
  | 'mist'
  | 'morning'
  | 'dusk'
  | 'sea'
  | 'moss'
  | 'rain'
  | 'coast'
  | 'silver'
  | 'sunset'
  | 'snow';

export interface PhotographyCoverConfig {
  preset?: PhotographyCoverPreset;
  gradient?: string[];
  ink?: 'light' | 'dark';
}

export type PhotographySpreadHint = 'auto' | 'hero' | 'panoramic' | 'bleed' | 'inset';

export interface PhotographyPhotoItem {
  title?: string;
  caption?: string;
  location?: string;
  shotDate?: Date;
  spread?: PhotographySpreadHint;
  /** Display src (WebP variant when available). */
  imageSrc: string;
  /** Responsive srcset for display variants; omit when unavailable. */
  imageSrcSet?: string;
  /** Full-resolution original CDN URL. */
  imageOriginalSrc?: string;
  imageWidth?: number;
  imageHeight?: number;
  exif?: PhotoExif;
}

export interface PhotographyBookSummary {
  slug: string;
  issue: number;
  title: string;
  /** Alternate locale title for bilingual cover pairing when different from title. */
  secondaryTitle?: string;
  theme?: string;
  note?: string;
  location?: string;
  dateRangeStart: Date;
  dateRangeEnd?: Date;
  dateRangeLabel: string;
  cover: PhotographyCoverConfig;
  photoCount: number;
  previewImageSrc?: string;
}

export interface PhotographyBookDetail extends PhotographyBookSummary {
  photos: PhotographyPhotoItem[];
}
