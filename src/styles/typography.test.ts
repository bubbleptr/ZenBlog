import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

const typography = readFileSync(new URL('./typography.css', import.meta.url), 'utf8');
const baseHead = readFileSync(new URL('../components/BaseHead.astro', import.meta.url), 'utf8');
const postLayout = readFileSync(
  new URL('../features/blog/components/BlogPostLayout.astro', import.meta.url),
  'utf8',
);

function themeBlock(name: string): string {
  const match = typography.match(new RegExp(`${name}:([^;]+);`));
  if (!match) {
    throw new Error(`Missing ${name} in typography.css`);
  }
  return match[1];
}

describe('Chinese typeface', () => {
  test('puts MiSans first in the sans stack so UI Latin and CJK share one face', () => {
    const stack = themeBlock('--font-sans-stack');

    expect(stack).toContain("'MiSans'");
    expect(stack.trimStart().startsWith("'MiSans'")).toBe(true);
  });

  test('keeps Chinese article titles on the Noto Serif SC stack', () => {
    expect(themeBlock('--font-serif-stack')).toContain("'Noto Serif SC'");
    expect(themeBlock('--font-article-title')).toContain('--font-serif-stack');
    expect(themeBlock('--font-article-title')).not.toContain('--font-sans-stack');
  });

  test('loads MiSans for UI/body and Noto Serif SC for Chinese titles', () => {
    expect(baseHead).toContain('MiSans');
    expect(baseHead).toContain('Noto+Serif+SC');
    expect(baseHead).not.toContain('Source+Serif');
    expect(baseHead).not.toContain('Shantell+Sans');
  });

  test('applies the article-title token to Chinese post titles and standfirsts', () => {
    expect(postLayout).toContain("lang === 'zh' ? 'font-family: var(--font-article-title)'");
  });

  test('uses Spectral for both display titles and English reading text', () => {
    expect(themeBlock('--font-display-stack').trimStart().startsWith("'Spectral'")).toBe(true);
    expect(themeBlock('--font-display-stack')).toContain("'Noto Serif SC'");
    expect(themeBlock('--font-serif-en-stack').trimStart().startsWith("'Spectral'")).toBe(true);
  });

  test('keeps one self-hosted hand font, Shantell Sans, with no CJK fallback', () => {
    const stack = themeBlock('--font-hand-stack');

    expect(stack.trimStart().startsWith("'Shantell Sans'")).toBe(true);
    expect(stack).not.toContain('Caveat');
    expect(stack).not.toContain('WenKai');
  });

  test('applies identical display metrics on zh and en pages so shared Latin titles never jump', () => {
    const globalCss = readFileSync(new URL('./global.css', import.meta.url), 'utf8');

    expect(globalCss).not.toMatch(/:lang\(zh\) \.display-(xl|lg|md)/);
  });

  test('pairs Spectral with a metric-matched Spectral Fallback to minimize layout shift', () => {
    const deskFonts = readFileSync(new URL('./desk-fonts.css', import.meta.url), 'utf8');

    expect(deskFonts).toContain("font-family: 'Spectral Fallback'");
    expect(deskFonts).toContain('size-adjust:');
    expect(deskFonts).toContain('ascent-override:');
    expect(deskFonts).toContain('descent-override:');
    expect(themeBlock('--font-serif-en-stack')).toContain("'Spectral', 'Spectral Fallback'");
    expect(themeBlock('--font-display-stack')).toContain("'Spectral', 'Spectral Fallback'");
  });

  test('imports only latin/latin-ext subsets in desk-fonts and preloads Spectral 400 latin', () => {
    const deskFonts = readFileSync(new URL('./desk-fonts.css', import.meta.url), 'utf8');

    expect(deskFonts).toContain('@fontsource/spectral/latin-400.css');
    expect(deskFonts).toContain('@fontsource/shantell-sans/latin-400.css');
    expect(deskFonts).not.toMatch(/@fontsource\/(?:spectral|shantell-sans)\/\d+(?:-italic)?\.css/);
    expect(baseHead).toContain('spectral-latin-400-normal.woff2');
  });

  test('enforces heading proximity reset and relative em sizing for inline code', () => {
    const globalCss = readFileSync(new URL('./global.css', import.meta.url), 'utf8');

    expect(globalCss).toContain('.prose :is(h2, h3, h4) + :is(p, ul, ol, pre, blockquote, table)');
    expect(globalCss).toMatch(/\.prose code:not\(pre code\)\s*\{[^}]*font-size:\s*0\.875em;/);
    expect(globalCss).toMatch(
      /\.prose:lang\(en\) code:not\(pre code\)\s*\{[^}]*font-size:\s*0\.8125em;/,
    );
  });

  test('scales display-xl and display-lg fluidly across mobile and desktop without locale overrides', () => {
    const globalCss = readFileSync(new URL('./global.css', import.meta.url), 'utf8');

    expect(globalCss).toMatch(/\.display-xl\s*\{[^}]*clamp\(/);
    expect(globalCss).toMatch(/\.display-lg\s*\{[^}]*clamp\(/);
    expect(globalCss).not.toMatch(/:lang\(zh\) \.display-(xl|lg|md)/);
  });

  test('keeps DarkroomLightbox EXIF labels at >= 11px without Chinese uppercase', () => {
    const lightbox = readFileSync(
      new URL('../features/photography/components/DarkroomLightbox.client.tsx', import.meta.url),
      'utf8',
    );

    expect(lightbox).toContain("lang === 'zh'");
    expect(lightbox).toContain('text-[11px]');
    expect(lightbox).not.toContain('text-[10px]');
  });

  test('uses display-lg and en dash for year spans in BookshelfStage', () => {
    const shelf = readFileSync(
      new URL('../features/photography/components/BookshelfStage.client.tsx', import.meta.url),
      'utf8',
    );

    expect(shelf).toContain('<h1 className="display-lg">');
    expect(shelf).toContain('`${min}–${max}`');
    expect(shelf).not.toContain('`${min} — ${max}`');
  });
});
