import { describe, expect, it } from 'vitest';
import { isPlayerCard, looksLikeCardCode, parseCardText, type Card } from '../src/model/arkhamdb';

describe('ArkhamDB card text', () => {
  it('splits icons, traits, bold text and line breaks', () => {
    const parts = parseCardText('[action]: <b>Fight.</b> You get +1 [combat].\nDraw 1 [[Tome]].');
    expect(parts).toEqual([
      { kind: 'icon', name: 'action' },
      { kind: 'text', text: ': ', bold: false, italic: false },
      { kind: 'text', text: 'Fight.', bold: true, italic: false },
      { kind: 'text', text: ' You get +1 ', bold: false, italic: false },
      { kind: 'icon', name: 'combat' },
      { kind: 'text', text: '.', bold: false, italic: false },
      { kind: 'break' },
      { kind: 'text', text: 'Draw 1 ', bold: false, italic: false },
      { kind: 'trait', text: 'Tome' },
      { kind: 'text', text: '.', bold: false, italic: false },
    ]);
  });

  it('drops tags it does not know, so no markup reaches the page', () => {
    const parts = parseCardText('<script>x</script><img src=a onerror=b>ok');
    expect(parts.every((p) => p.kind !== 'text' || !p.text.includes('<'))).toBe(true);
    expect(parts.map((p) => (p.kind === 'text' ? p.text : '')).join('')).toBe('xok');
  });

  it('keeps player cards and leaves out encounter cards', () => {
    const base = { code: '01020', name: 'Machete' } as Card;
    expect(isPlayerCard({ ...base, type_code: 'asset' })).toBe(true);
    expect(isPlayerCard({ ...base, type_code: 'enemy' })).toBe(false);
    expect(isPlayerCard({ ...base, type_code: 'treachery', encounter_code: 'torch' })).toBe(false);
    expect(isPlayerCard({ ...base, type_code: 'asset', encounter_code: 'torch' })).toBe(false);
  });

  it('recognises card numbers', () => {
    expect(looksLikeCardCode('01020')).toBe(true);
    expect(looksLikeCardCode(' 03006b ')).toBe(true);
    expect(looksLikeCardCode('Machete')).toBe(false);
  });
});
