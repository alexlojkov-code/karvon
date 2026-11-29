import { describe, expect, it } from 'vitest';
import { buildMap } from '../../src/lib/map';
import { CITIES } from '../../src/data/cities';

const map = buildMap({ width: 1600, height: 760 });

describe('buildMap', () => {
  it('projects every city inside the viewBox', () => {
    expect(map.cities).toHaveLength(CITIES.length);
    for (const c of map.cities) {
      expect(c.x).toBeGreaterThan(0);
      expect(c.x).toBeLessThan(map.width);
      expect(c.y).toBeGreaterThan(0);
      expect(c.y).toBeLessThan(map.height);
    }
  });

  it('places cities along the route in strictly increasing order', () => {
    const at = map.cities.map((c) => c.at);
    expect(at[0]).toBe(0);
    expect(at.at(-1)).toBe(1);
    for (let i = 1; i < at.length; i++) expect(at[i]!).toBeGreaterThan(at[i - 1]!);
  });

  it('keeps Chang’an in the east and Constantinople in the west', () => {
    const first = map.cities[0]!;
    const last = map.cities.at(-1)!;
    expect(first.id).toBe('changan');
    expect(last.id).toBe('constantinople');
    expect(first.x).toBeGreaterThan(last.x);
  });

  it('fits the SVG budget', () => {
    const bytes = Buffer.byteLength(map.landPath + map.routePath, 'utf8');
    expect(bytes).toBeLessThan(60_000);
  });
});
