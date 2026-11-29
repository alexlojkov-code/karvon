/**
 * Генератор орнамента гирих методом «многоугольники в контакте» (Хэнкин; описан у Крейга Каплана
 * в «Islamic star patterns from polygons in contact»). Из середины каждого ребра замощения
 * выпускаются два луча под углом контакта θ; лучи соседних рёбер пересекаются внутри многоугольника.
 * Вызывается только на этапе сборки — в браузер попадает готовый SVG.
 */

export interface GirihOptions {
  tiling: 'square' | 'octagon-square';
  /** градусы, 0 < θ < 90 */
  contactAngle: number;
  /** длина ребра многоугольника в единицах viewBox */
  cell: number;
  cols: number;
  rows: number;
  /** оставить только отрезки внутри круга, вписанного в viewBox */
  circular?: boolean;
  /** шаг колец для поэтапной отрисовки (по умолчанию — cell) */
  ringStep?: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GirihResult {
  segments: Segment[];
  /** d-атрибуты, сгруппированные по удалённости от центра */
  rings: string[];
  viewBox: string;
  width: number;
  height: number;
}

type Pt = readonly [number, number];
const EPS = 1e-6;
const round = (n: number) => Math.round(n * 100) / 100;

function regular(cx: number, cy: number, n: number, r: number, start: number): Pt[] {
  return Array.from({ length: n }, (_, k) => {
    const t = start + (k * 2 * Math.PI) / n;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)] as const;
  });
}

function tile(opts: GirihOptions): { polys: Pt[][]; width: number; height: number } {
  const a = opts.cell;
  const polys: Pt[][] = [];
  if (opts.tiling === 'square') {
    const R = a / Math.SQRT2;
    for (let i = -1; i <= opts.cols; i++)
      for (let j = -1; j <= opts.rows; j++) polys.push(regular(i * a + a / 2, j * a + a / 2, 4, R, Math.PI / 4));
    return { polys, width: opts.cols * a, height: opts.rows * a };
  }
  // 4.8.8: восьмиугольники в узлах решётки, квадраты (ромбом) в промежутках
  const p = a * (1 + Math.SQRT2);
  const R8 = a / (2 * Math.sin(Math.PI / 8));
  const R4 = a / Math.SQRT2;
  for (let i = -1; i <= opts.cols; i++)
    for (let j = -1; j <= opts.rows; j++) {
      polys.push(regular(i * p, j * p, 8, R8, Math.PI / 8));
      polys.push(regular(i * p + p / 2, j * p + p / 2, 4, R4, 0));
    }
  return { polys, width: opts.cols * p, height: opts.rows * p };
}

const rot = ([x, y]: Pt, t: number): Pt => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];

function intersect(P: Pt, d: Pt, Q: Pt, e: Pt): Pt | null {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < EPS) return null;
  const t = ((Q[0] - P[0]) * e[1] - (Q[1] - P[1]) * e[0]) / den;
  const s = ((Q[0] - P[0]) * d[1] - (Q[1] - P[1]) * d[0]) / den;
  if (t < -EPS || s < -EPS) return null; // лучи, а не прямые
  return [P[0] + d[0] * t, P[1] + d[1] * t];
}

function hankin(poly: Pt[], theta: number): Segment[] {
  const n = poly.length;
  const mids: Pt[] = [];
  const dirs: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const A = poly[k]!;
    const B = poly[(k + 1) % n]!;
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    mids.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]);
    dirs.push([(B[0] - A[0]) / L, (B[1] - A[1]) / L]);
  }
  const out: Segment[] = [];
  for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n;
    const d1 = rot(dirs[k]!, theta);
    const d2 = rot([-dirs[k2]![0], -dirs[k2]![1]], -theta);
    const X = intersect(mids[k]!, d1, mids[k2]!, d2);
    if (!X) continue;
    out.push({ x1: mids[k]![0], y1: mids[k]![1], x2: X[0], y2: X[1] });
    out.push({ x1: X[0], y1: X[1], x2: mids[k2]![0], y2: mids[k2]![1] });
  }
  return out;
}

/** Отсечение отрезка прямоугольником (Лян — Барски) */
function clipRect(s: Segment, w: number, h: number): Segment | null {
  let t0 = 0;
  let t1 = 1;
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const checks: [number, number][] = [
    [-dx, s.x1],
    [dx, w - s.x1],
    [-dy, s.y1],
    [dy, h - s.y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < EPS) {
      if (q < 0) return null;
      continue;
    }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r);
    else t1 = Math.min(t1, r);
    if (t0 > t1) return null;
  }
  return { x1: s.x1 + dx * t0, y1: s.y1 + dy * t0, x2: s.x1 + dx * t1, y2: s.y1 + dy * t1 };
}

/** Отсечение отрезка кругом */
function clipCircle(s: Segment, cx: number, cy: number, r: number): Segment | null {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const fx = s.x1 - cx;
  const fy = s.y1 - cy;
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * c;
  if (disc <= 0 || a < EPS) return null;
  const sq = Math.sqrt(disc);
  const t0 = Math.max(0, (-b - sq) / (2 * a));
  const t1 = Math.min(1, (-b + sq) / (2 * a));
  if (t0 >= t1) return null;
  return { x1: s.x1 + dx * t0, y1: s.y1 + dy * t0, x2: s.x1 + dx * t1, y2: s.y1 + dy * t1 };
}

const key = (x: number, y: number) => `${round(x)},${round(y)}`;

/** Сливает отрезки на одной прямой, соединённые концами (меньше узлов в SVG) */
export function mergeCollinear(segs: Segment[]): Segment[] {
  const list = segs.map((s) => ({ ...s, alive: true }));
  const byEnd = new Map<string, number[]>();
  const add = (i: number) => {
    const s = list[i]!;
    for (const k of [key(s.x1, s.y1), key(s.x2, s.y2)]) {
      const arr = byEnd.get(k) ?? [];
      arr.push(i);
      byEnd.set(k, arr);
    }
  };
  list.forEach((_, i) => add(i));
  let changed = true;
  while (changed) {
    changed = false;
    for (const [k, ids] of byEnd) {
      const live = ids.filter((i) => list[i]!.alive);
      if (live.length !== 2) continue;
      const [i, j] = live as [number, number];
      const a = list[i]!;
      const b = list[j]!;
      const ax = a.x2 - a.x1;
      const ay = a.y2 - a.y1;
      const bx = b.x2 - b.x1;
      const by = b.y2 - b.y1;
      const cross = ax * by - ay * bx;
      if (Math.abs(cross) > 1e-3 * Math.hypot(ax, ay) * Math.hypot(bx, by)) continue;
      const aFar = key(a.x1, a.y1) === k ? [a.x2, a.y2] : [a.x1, a.y1];
      const bFar = key(b.x1, b.y1) === k ? [b.x2, b.y2] : [b.x1, b.y1];
      a.alive = false;
      b.alive = false;
      list.push({ x1: aFar[0]!, y1: aFar[1]!, x2: bFar[0]!, y2: bFar[1]!, alive: true });
      add(list.length - 1);
      changed = true;
      break;
    }
  }
  return list.filter((s) => s.alive).map(({ x1, y1, x2, y2 }) => ({ x1, y1, x2, y2 }));
}

function dedupe(segs: Segment[]): Segment[] {
  const seen = new Set<string>();
  const out: Segment[] = [];
  for (const s of segs) {
    const a = key(s.x1, s.y1);
    const b = key(s.x2, s.y2);
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(k) || a === b) continue;
    seen.add(k);
    out.push(s);
  }
  return out;
}

export function toPath(segs: Segment[]): string {
  return segs.map((s) => `M${round(s.x1)} ${round(s.y1)}L${round(s.x2)} ${round(s.y2)}`).join('');
}

export function generateGirih(opts: GirihOptions): GirihResult {
  if (!(opts.contactAngle > 0 && opts.contactAngle < 90)) throw new RangeError('contactAngle must be in (0, 90)');
  const theta = (opts.contactAngle * Math.PI) / 180;
  const { polys, width, height } = tile(opts);
  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(width, height) / 2;

  let segs = polys.flatMap((p) => hankin(p, theta));
  segs = segs
    .map((s) => (opts.circular ? clipCircle(s, cx, cy, R) : clipRect(s, width, height)))
    .filter((s): s is Segment => s !== null);
  segs = mergeCollinear(dedupe(segs))
    .map((s) => ({ x1: round(s.x1), y1: round(s.y1), x2: round(s.x2), y2: round(s.y2) }))
    .filter((s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 0.05);

  const step = opts.ringStep ?? opts.cell;
  const groups = new Map<number, Segment[]>();
  for (const s of segs) {
    const r = Math.floor(Math.hypot((s.x1 + s.x2) / 2 - cx, (s.y1 + s.y2) / 2 - cy) / step);
    const g = groups.get(r) ?? [];
    g.push(s);
    groups.set(r, g);
  }
  const rings = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => toPath(g));

  return {
    segments: segs,
    rings,
    viewBox: `0 0 ${round(width)} ${round(height)}`,
    width: round(width),
    height: round(height),
  };
}
