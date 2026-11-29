/**
 * «Песок → гирих»: песчинки поднимаются из пустыни и складываются в орнамент пролога.
 * Canvas 2D, один цикл кадров (gsap.ticker), пачечная отрисовка: на кадр — несколько fill().
 *
 * Координаты домов частиц берутся из того же SVG, что видят без JS (пунктир .dt):
 * точка ставится через каждый период пунктира, как в статичном узоре.
 */
import { gsap } from 'gsap';
import { mulberry32 } from '../../../lib/random';

interface Grain {
  /** дом в координатах viewBox */
  hx: number;
  hy: number;
  /** нормированное расстояние от центра 0…1 */
  d: number;
  /** базовая яркость и радиус (в единицах viewBox) */
  a: number;
  r: number;
  /** старт полёта (в px холста — пересчитывается при ресайзе) */
  sx: number;
  sy: number;
  /** закрутка траектории и задержка */
  swirl: number;
  delay: number;
  /** личная фаза «дыхания» и сила ветра */
  phase: number;
  wind: number;
  /** текущее положение и скорость (px) */
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface SandOptions {
  /** доля частиц: 1 — все, 0.5 — каждая вторая (телефоны) */
  density: number;
  /** поворот узора по скроллу, градусы (как у SVG-линий) */
  maxRotation: number;
  /** реагировать на курсор (только точный указатель) */
  pointer: boolean;
  /** откуда летит песок: из пустыни снизу (пролог) или с запада, куда его унёс ветер (эпилог) */
  origin?: 'below' | 'west';
  /** гасить песок по скроллу (пролог) */
  windOnScroll?: boolean;
  /** на светлой бумаге песок темнее, блик — бирюзовый */
  tone?: 'paper' | 'night';
}

export interface Sand {
  /** прогресс сборки 0…1 (управляется таймлайном вступления) */
  readonly state: { build: number; scroll: number };
  /** длительность полёта последней песчинки в долях `build` */
  start(): void;
  stop(): void;
  resize(): void;
  destroy(): void;
}

const TONES = {
  night: { base: [201, 154, 46], hi: [242, 205, 120] }, // --c-gold и блик волны
  paper: { base: [150, 108, 28], hi: [22, 138, 144] }, // тёмное золото и бирюза глазури
} as const;
const PERIOD = 4.6; // шаг пунктира в SVG
const BUCKETS = 8; // уровней яркости → 8 вызовов fill() на кадр
const outEase = gsap.parseEase('expo.out');
/** Доля общего прогресса сборки на полёт одной песчинки: задержки занимают до 0,73 */
const FLIGHT = 1 - 0.55 - 0.18;

/** Разбирает d вида «Mx yLx y…» на отрезки */
function segmentsOf(d: string): [number, number, number, number][] {
  const nums = d.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  const out: [number, number, number, number][] = [];
  for (let i = 0; i + 3 < nums.length; i += 4) out.push([nums[i]!, nums[i + 1]!, nums[i + 2]!, nums[i + 3]!]);
  return out;
}

export function createSand(canvas: HTMLCanvasElement, svg: SVGSVGElement, opts: SandOptions): Sand {
  const ctx = canvas.getContext('2d');
  const vb = svg.viewBox.baseVal;
  const cxV = vb.width / 2;
  const cyV = vb.height / 2;
  const R = Math.min(vb.width, vb.height) / 2;
  const rnd = mulberry32(1437);

  // 1. Дома частиц — точки пунктира из SVG
  const grains: Grain[] = [];
  const seen = new Set<string>();
  for (const path of svg.querySelectorAll<SVGPathElement>('.dt')) {
    const a = Number(path.getAttribute('opacity') ?? 1);
    const r = Number(path.getAttribute('stroke-width') ?? 2) / 2;
    for (const [x1, y1, x2, y2] of segmentsOf(path.getAttribute('d') ?? '')) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.max(1, Math.round(len / PERIOD));
      for (let i = 0; i <= n; i++) {
        const hx = x1 + ((x2 - x1) * i) / n;
        const hy = y1 + ((y2 - y1) * i) / n;
        const key = `${Math.round(hx * 2)}:${Math.round(hy * 2)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (rnd() > opts.density) continue;
        const d = Math.min(1, Math.hypot(hx - cxV, hy - cyV) / R);
        grains.push({
          hx,
          hy,
          d,
          a,
          r,
          sx: 0,
          sy: 0,
          swirl: (rnd() - 0.5) * 2,
          // центр собирается первым, края позже, с живым разбросом
          delay: d * 0.55 + rnd() * 0.18,
          phase: rnd() * Math.PI * 2,
          wind: 0.6 + rnd() * 0.8,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
        });
      }
    }
  }

  // 2. Геометрия холста: холст покрывает весь первый экран, SVG — его часть
  let W = 0;
  let H = 0;
  let dpr = 1;
  let ox = 0; // левый верхний угол SVG в px холста
  let oy = 0;
  let k = 1; // px на единицу viewBox
  let dim = 1; // приглушение: песок наследует непрозрачность SVG (в эпилоге на телефоне узор лежит под текстом)
  const measure = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = canvas.getBoundingClientRect();
    // SVG может быть повёрнут скроллом — ширину берём из layout, центр из bounding box
    W = c.width;
    H = c.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const sw = svg.clientWidth || svg.getBoundingClientRect().width;
    k = sw / vb.width;
    dim = Number(getComputedStyle(svg).opacity) || 1;
    const sr = svg.getBoundingClientRect();
    const scx = sr.left + sr.width / 2 - c.left;
    const scy = sr.top + sr.height / 2 - c.top;
    ox = scx - cxV * k;
    oy = scy - cyV * k;
    const r2 = mulberry32(751);
    for (const g of grains) {
      if (opts.origin === 'west') {
        // Ветер возвращает песок с запада — слева за краем экрана
        g.sx = -W * (0.05 + r2() * 0.35);
        g.sy = H * (0.1 + r2() * 0.8);
      } else {
        // Песок поднимается из «пустыни» под заголовком: широкая полоса ниже экрана
        g.sx = W * (0.5 + (r2() - 0.5) * 1.3);
        g.sy = H * (1.02 + r2() * 0.25);
      }
    }
  };
  measure();

  const state = { build: 0, scroll: 0 };
  const pointer = { x: -1e4, y: -1e4, active: false };
  const ripples: { x: number; y: number; t: number }[] = [];
  let running = false;
  let time = 0;

  // Пачки по яркости: на кадр — BUCKETS путей вместо тысяч fill()
  const buckets: Path2D[] = [];
  const hiBuckets: Path2D[] = [];

  const frame = (_t: number, deltaMs: number) => {
    if (!ctx) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    time += dt;
    const build = state.build;
    const scroll = state.scroll;
    const rot = ((opts.maxRotation * scroll) / 180) * Math.PI;
    const scl = 1 + 0.2 * scroll;
    const cos = Math.cos(rot) * scl;
    const sin = Math.sin(rot) * scl;
    const centerX = ox + cxV * k;
    const centerY = oy + cyV * k;

    // Волна света раз в 6 с — от центра к краю
    const cycle = time % 6;
    const waveR = cycle < 2.4 ? (cycle / 2.4) * 1.15 : -1;

    for (let b = 0; b < BUCKETS; b++) {
      buckets[b] = new Path2D();
      hiBuckets[b] = new Path2D();
    }

    for (const g of grains) {
      // Дом с учётом поворота и масштаба по скроллу
      const lx = (g.hx - cxV) * k;
      const ly = (g.hy - cyV) * k;
      let tx = centerX + lx * cos - ly * sin;
      let ty = centerY + lx * sin + ly * cos;

      // «Дыхание» — меньше пикселя, у каждой песчинки своя фаза
      tx += Math.sin(time * 0.9 + g.phase) * 0.6;
      ty += Math.cos(time * 0.7 + g.phase) * 0.6;

      // Ветер по скроллу: песок сдувает на запад (влево) и вверх
      if (opts.windOnScroll !== false && scroll > 0) {
        const s = scroll * scroll;
        tx -= s * W * 0.55 * g.wind * (0.4 + g.d);
        ty -= s * H * 0.18 * g.wind + Math.sin(g.phase + scroll * 6) * s * 40;
      }

      // Полёт из пустыни: по квадратичной кривой с закруткой
      const local = Math.min(1, Math.max(0, (build - g.delay) / FLIGHT));
      let alphaScale = 1;
      if (local < 1) {
        const e = outEase(local);
        const mx = (g.sx + tx) / 2 + g.swirl * W * 0.18;
        const my = (g.sy + ty) / 2 - Math.abs(g.swirl) * H * 0.12;
        const u = 1 - e;
        g.x = u * u * g.sx + 2 * u * e * mx + e * e * tx;
        g.y = u * u * g.sy + 2 * u * e * my + e * e * ty;
        g.vx = 0;
        g.vy = 0;
        alphaScale = Math.min(1, local * 3);
        if (local <= 0) continue;
      } else {
        // Пружина к дому + отталкивание курсором и волнами касаний
        let fx = (tx - g.x) * 0.09;
        let fy = (ty - g.y) * 0.09;
        if (pointer.active) {
          const dx = g.x - pointer.x;
          const dy = g.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 110 * 110 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / 110) * 3.2;
            fx += (dx / d) * f;
            fy += (dy / d) * f;
          }
        }
        for (const rp of ripples) {
          const age = time - rp.t;
          const front = age * 520;
          const dx = g.x - rp.x;
          const dy = g.y - rp.y;
          const d = Math.hypot(dx, dy) || 1;
          const band = Math.exp(-(((d - front) / 26) ** 2)) * Math.max(0, 1 - age / 1.1);
          if (band > 0.01) {
            fx += (dx / d) * band * 6;
            fy += (dy / d) * band * 6;
          }
        }
        g.vx = (g.vx + fx) * 0.78;
        g.vy = (g.vy + fy) * 0.78;
        g.x += g.vx;
        g.y += g.vy;
      }

      // Яркость: база кольца + волна света + возбуждение от движения
      const wave = waveR > 0 ? Math.exp(-(((g.d - waveR) / 0.07) ** 2)) : 0;
      const excite = Math.min(1, Math.hypot(g.vx, g.vy) * 0.25);
      const fade = opts.windOnScroll !== false && scroll > 0.4 ? Math.max(0, 1 - (scroll - 0.4) / 0.6) : 1;
      const alpha = Math.min(1, (g.a + wave * 0.5 + excite * 0.4) * alphaScale * fade) * dim;
      if (alpha < 0.02) continue;
      const radius = g.r * k * (1 + wave * 0.35 + excite * 0.3);
      const b = Math.min(BUCKETS - 1, Math.floor(alpha * BUCKETS));
      const target = wave > 0.35 || excite > 0.35 ? hiBuckets[b]! : buckets[b]!;
      target.moveTo(g.x + radius, g.y);
      target.arc(g.x, g.y, radius, 0, Math.PI * 2);
    }

    for (let i = ripples.length - 1; i >= 0; i--) if (time - ripples[i]!.t > 1.1) ripples.splice(i, 1);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const { base: GOLD, hi: GOLD_HI } = TONES[opts.tone ?? 'night'];
    for (let b = 0; b < BUCKETS; b++) {
      const a = (b + 0.5) / BUCKETS;
      ctx.fillStyle = `rgba(${GOLD[0]},${GOLD[1]},${GOLD[2]},${a.toFixed(3)})`;
      ctx.fill(buckets[b]!);
      ctx.fillStyle = `rgba(${GOLD_HI[0]},${GOLD_HI[1]},${GOLD_HI[2]},${a.toFixed(3)})`;
      ctx.fill(hiBuckets[b]!);
    }
  };

  // Курсор: координаты в px холста; на тач-экранах — волна от касания
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const c = canvas.getBoundingClientRect();
    pointer.x = e.clientX - c.left;
    pointer.y = e.clientY - c.top;
    pointer.active = true;
  };
  const onLeave = () => {
    pointer.active = false;
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || state.build < 1) return;
    const c = canvas.getBoundingClientRect();
    ripples.push({ x: e.clientX - c.left, y: e.clientY - c.top, t: time });
    if (ripples.length > 4) ripples.shift();
  };
  const host = canvas.parentElement ?? canvas;
  if (opts.pointer) {
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });
  }
  host.addEventListener('pointerdown', onDown, { passive: true });

  return {
    state,
    start() {
      if (running) return;
      running = true;
      gsap.ticker.add(frame);
    },
    stop() {
      if (!running) return;
      running = false;
      gsap.ticker.remove(frame);
    },
    resize() {
      measure();
    },
    destroy() {
      gsap.ticker.remove(frame);
      running = false;
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
