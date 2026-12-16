import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { getNextMacNote, initMacEasterEgg, MAC_NOTES } from '@/features/home/mac-easter-egg.client';

describe('mac easter egg', () => {
  let dom: Window;

  beforeEach(() => {
    dom = new Window({ url: 'https://example.com/' });
    globalThis.window = dom as unknown as Window & typeof globalThis.window;
    globalThis.document = dom.document;
    globalThis.HTMLElement = dom.HTMLElement;
    globalThis.Element = dom.Element;

    document.body.innerHTML = `
      <div class="mac-wrap">
        <button type="button" class="mac-toy" data-mac-toy>
          <span class="mac-crt-overlay"></span>
        </button>
        <span class="mac-note" data-mac-note></span>
      </div>
    `;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('getNextMacNote cycles through MAC_NOTES cleanly', () => {
    expect(getNextMacNote(0)).toBe(MAC_NOTES[0]);
    expect(getNextMacNote(MAC_NOTES.length)).toBe(MAC_NOTES[0]);
    expect(getNextMacNote(2)).toBe(MAC_NOTES[2]);
  });

  test('clicking the Mac toy sets data-booting and rotates the handwritten note cleanly', () => {
    initMacEasterEgg();
    const toy = document.querySelector<HTMLElement>('[data-mac-toy]')!;
    const note = document.querySelector<HTMLElement>('[data-mac-note]')!;

    toy.click();
    expect(toy.getAttribute('data-booting')).toBe('true');
    expect(note.getAttribute('data-visible')).toBe('true');
    expect(note.textContent).toBe(MAC_NOTES[0]);

    toy.click();
    expect(toy.getAttribute('data-booting')).toBe('true');
    expect(note.getAttribute('data-visible')).toBe('true');
    expect(note.textContent).toBe(MAC_NOTES[1]);
  });
});
