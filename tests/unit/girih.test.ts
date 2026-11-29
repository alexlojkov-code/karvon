import { describe, expect, it } from 'vitest';
import { generateGirih, mergeCollinear, type GirihOptions } from '../../src/lib/girih';

const HERO: GirihOptions = { tiling: 'octagon-square', contactAngle: 67.5, cell: 34, cols: 4, rows: 4, circular: true };

const mid = (s: { x1: number; y1: number; x2: number; y2: number }) => [(s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2] as const;

describe('generateGirih', () => {
  it('is deterministic', () => {
    expect(generateGirih(HERO)).toEqual(generateGirih(HERO));
    expect(generateGirih(HERO).rings.join('').slice(0, 400)).toMatchSnapshot();
  });

  it('keeps every point inside the viewBox', () => {
    for (const opts of [HERO, { ...HERO, circular: false }, { ...HERO, tiling: 'square' as const, contactAngle: 60 }]) {
      const g = generateGirih(opts);
      for (const s of g.segments) {
        for (const [x, y] of [
          [s.x1, s.y1],
          [s.x2, s.y2],
        ]) {
          expect(x).toBeGreaterThanOrEqual(-0.01);
          expect(y).toBeGreaterThanOrEqual(-0.01);
          expect(x).toBeLessThanOrEqual(g.width + 0.01);
          expect(y).toBeLessThanOrEqual(g.height + 0.01);
        }
      }
    }
  });

  it('has no zero-length segments', () => {
    for (const s of generateGirih(HERO).segments) {
      expect(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)).toBeGreaterThan(0.05);
    }
  });

  it('is invariant to a 90° rotation around the centre', () => {
    const g = generateGirih({ ...HERO, circular: false });
    const cx = g.width / 2;
    const cy = g.height / 2;
    const mids = g.segments.map(mid);
    // Отрезки у самого края обрезаны рамкой несимметрично — сравниваем внутреннюю область
    const inner = mids.filter(([x, y]) => Math.hypot(x - cx, y - cy) < g.width * 0.35);
    expect(inner.length).toBeGreaterThan(50);
    for (const [x, y] of inner) {
      const rx = cx - (y - cy);
      const ry = cy + (x - cx);
      const found = mids.some(([mx, my]) => Math.abs(mx - rx) < 0.05 && Math.abs(my - ry) < 0.05);
      expect(found, `no rotated match for (${x}, ${y})`).toBe(true);
    }
  });

  it('groups segments into rings from the centre outwards', () => {
    const g = generateGirih(HERO);
    expect(g.rings.length).toBeGreaterThan(3);
    expect(g.rings.every((d) => d.startsWith('M'))).toBe(true);
  });

  it('fits the hero SVG budget (< 40 KB)', () => {
    const g = generateGirih(HERO);
    expect(Buffer.byteLength(g.rings.join(''), 'utf8')).toBeLessThan(40_000);
  });

  it('rejects invalid contact angles', () => {
    expect(() => generateGirih({ ...HERO, contactAngle: 90 })).toThrow(RangeError);
    expect(() => generateGirih({ ...HERO, contactAngle: 0 })).toThrow(RangeError);
  });
});

describe('mergeCollinear', () => {
  it('merges two collinear segments that share an end', () => {
    const out = mergeCollinear([
      { x1: 0, y1: 0, x2: 1, y2: 1 },
      { x1: 1, y1: 1, x2: 2, y2: 2 },
    ]);
    expect(out).toHaveLength(1);
  });
  it('keeps segments that meet at an angle', () => {
    const out = mergeCollinear([
      { x1: 0, y1: 0, x2: 1, y2: 0 },
      { x1: 1, y1: 0, x2: 1, y2: 1 },
    ]);
    expect(out).toHaveLength(2);
  });
});

import { generateStars, mulberry32 } from '../../src/lib/random';

describe('random', () => {
  it('is reproducible for the same seed', () => {
    expect(generateStars(10, 7)).toEqual(generateStars(10, 7));
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
  it('keeps stars inside the unit square', () => {
    for (const s of generateStars(1018)) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(1);
    }
  });
});
