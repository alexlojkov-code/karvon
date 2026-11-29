import { describe, expect, it } from 'vitest';
import { FACTS, FACT_IDS, LANGS, type Fact } from '../../src/data/facts';

describe('fact registry', () => {
  it('has at least one https source per fact', () => {
    for (const id of FACT_IDS) {
      const f: Fact = FACTS[id];
      expect(f.sources.length, id).toBeGreaterThan(0);
      for (const s of f.sources) {
        expect(s.url.startsWith('https://'), `${id}: ${s.url}`).toBe(true);
        expect(s.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it('has every text in every language', () => {
    for (const id of FACT_IDS) {
      const f: Fact = FACTS[id];
      for (const lang of LANGS) {
        expect(f.value[lang], `${id}.value.${lang}`).toBeTruthy();
        expect(f.label[lang], `${id}.label.${lang}`).toBeTruthy();
        expect(f.statement[lang], `${id}.statement.${lang}`).toBeTruthy();
      }
    }
  });

  it('explains every disputed fact in all languages', () => {
    for (const id of FACT_IDS) {
      const f: Fact = FACTS[id];
      if (!f.disputed) continue;
      for (const lang of LANGS) expect(f.note?.[lang], `${id}.note.${lang}`).toBeTruthy();
    }
  });

  it('writes Uzbek oʻ and gʻ with U+02BB, not with apostrophes', () => {
    for (const id of FACT_IDS) {
      const f: Fact = FACTS[id];
      const uz = [f.value.uz, f.label.uz, f.statement.uz, f.note?.uz ?? ''].join(' ');
      expect(uz, id).not.toMatch(/[oOgG]['’‘`]/);
    }
  });
});
