import type { PhotographyCoverConfig, PhotographyCoverPreset } from '@/types/content';

export interface ResolvedCoverStyle {
  background: string;
  ink: 'light' | 'dark';
  topInk: 'light' | 'dark';
  bottomInk: 'light' | 'dark';
  spineColor: string;
  swatchColor: string;
}

interface CoverPresetSpec {
  stops: string[];
  topInk: 'light' | 'dark';
  bottomInk: 'light' | 'dark';
  spineColor: string;
  swatchColor: string;
}

const COVER_PRESETS: Record<PhotographyCoverPreset, CoverPresetSpec> = {
  // Fog Wisteria: muted lavender into pale mist
  mist: {
    stops: ['#cbc8dc 0%', '#dedbe8 42%', '#efede8 100%'],
    topInk: 'dark',
    bottomInk: 'dark',
    spineColor: '#b4b0c7',
    swatchColor: '#cbc8dc',
  },
  // Morning: warm limestone gray into sunlit gamboge paper
  morning: {
    stops: ['#c9c7c2 0%', '#dfd49b 48%', '#efe38a 100%'],
    topInk: 'dark',
    bottomInk: 'dark',
    spineColor: '#bdb795',
    swatchColor: '#e2d78f',
  },
  // Dusk Sakura: twilight slate into soft rose mist
  dusk: {
    stops: ['#313447 0%', '#68657f 52%', '#d4b8be 100%'],
    topInk: 'light',
    bottomInk: 'dark',
    spineColor: '#252736',
    swatchColor: '#68657f',
  },
  // Deep Sea: abyssal ink into ocean slate
  sea: {
    stops: ['#101826 0%', '#1b2d45 54%', '#4a6b82 100%'],
    topInk: 'light',
    bottomInk: 'light',
    spineColor: '#0c121c',
    swatchColor: '#1b2d45',
  },
  // Moss: misty sage into quiet forest shadow
  moss: {
    stops: ['#c5cfc7 0%', '#7f9384 52%', '#38483d 100%'],
    topInk: 'dark',
    bottomInk: 'light',
    spineColor: '#7b8d80',
    swatchColor: '#7f9384',
  },
  // After Rain: cool wet concrete into bamboo celadon
  rain: {
    stops: ['#d2d9d6 0%', '#9cb5ae 55%', '#536f68 100%'],
    topInk: 'dark',
    bottomInk: 'light',
    spineColor: '#8aa39c',
    swatchColor: '#9cb5ae',
  },
  // Coast: pale sea-foam into sandstone horizon
  coast: {
    stops: ['#b8d3d6 0%', '#dce4e2 56%', '#e8ddd0 100%'],
    topInk: 'dark',
    bottomInk: 'dark',
    spineColor: '#9db8bc',
    swatchColor: '#b8d3d6',
  },
  // Silver Halide: charcoal silver into darkroom obsidian
  silver: {
    stops: ['#4a4c50 0%', '#28292c 55%', '#151618 100%'],
    topInk: 'light',
    bottomInk: 'light',
    spineColor: '#1e1f22',
    swatchColor: '#28292c',
  },
  // Sunset: burnt vermilion into amber dusk
  sunset: {
    stops: ['#733223 0%', '#be5b38 48%', '#e2b185 100%'],
    topInk: 'light',
    bottomInk: 'dark',
    spineColor: '#5c271b',
    swatchColor: '#be5b38',
  },
  // First Snow: porcelain white into quiet silver blue
  snow: {
    stops: ['#f3f4f6 0%', '#e4e9ee 58%', '#c9d3dd 100%'],
    topInk: 'dark',
    bottomInk: 'dark',
    spineColor: '#ccd3db',
    swatchColor: '#e4e9ee',
  },
};

function inferInkFromHex(color: string): 'light' | 'dark' {
  const match = color.trim().match(/^#([0-9a-f]{6})$/i);
  if (!match) return 'dark';
  const hex = match[1];
  const r = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const g = Number.parseInt(hex.slice(2, 4), 16) / 255;
  const b = Number.parseInt(hex.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.48 ? 'light' : 'dark';
}

/**
 * Resolve CSS gradient, spine tint, swatch color, and adaptive top/bottom ink contrast for a photobook cover.
 */
export function resolveCoverStyle(cover: PhotographyCoverConfig): ResolvedCoverStyle {
  if (cover.gradient && cover.gradient.length >= 2) {
    const stops = cover.gradient.map((color, idx) => {
      const pct = Math.round((idx / (cover.gradient!.length - 1)) * 100);
      return `${color} ${pct}%`;
    });
    const topStop = cover.gradient[0];
    const bottomStop = cover.gradient[cover.gradient.length - 1];
    const topInk = cover.ink ?? inferInkFromHex(topStop);
    const bottomInk = cover.ink ?? inferInkFromHex(bottomStop);
    return {
      background: `linear-gradient(180deg, ${stops.join(', ')})`,
      ink: topInk,
      topInk,
      bottomInk,
      spineColor: topStop,
      swatchColor: cover.gradient[Math.floor(cover.gradient.length / 2)] ?? topStop,
    };
  }

  const preset = COVER_PRESETS[cover.preset ?? 'mist'];
  const topInk = cover.ink ?? preset.topInk;
  const bottomInk = cover.ink ?? preset.bottomInk;
  return {
    background: `linear-gradient(180deg, ${preset.stops.join(', ')})`,
    ink: topInk,
    topInk,
    bottomInk,
    spineColor: preset.spineColor,
    swatchColor: preset.swatchColor,
  };
}
