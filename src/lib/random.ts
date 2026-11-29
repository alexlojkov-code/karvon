/** Сидированный PRNG (mulberry32): одинаковая картинка при каждой сборке и в каждом браузере. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Star {
  /** 0…1 по ширине */
  x: number;
  /** 0…1 по высоте */
  y: number;
  /** яркость 0…1: ярких звёзд мало, тусклых много */
  b: number;
}

export function generateStars(count: number, seed = 1437): Star[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    x: rnd(),
    y: rnd(),
    b: Math.pow(rnd(), 3.2),
  }));
}
