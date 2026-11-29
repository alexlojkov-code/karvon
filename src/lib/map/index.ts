/**
 * Сборка SVG-карты Шёлкового пути на этапе build (SPEC §8): в браузер попадают готовые d-атрибуты,
 * 0 КБ рантайма. Суша — Natural Earth (world-atlas, 1:110m).
 */
import { geoMercator, geoPath } from 'd3-geo';
import { line, curveCatmullRom } from 'd3-shape';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Feature, Geometry, MultiPolygon, Polygon } from 'geojson';
import { svgPathProperties } from 'svg-path-properties';
import land110 from 'world-atlas/land-110m.json' with { type: 'json' };
import { CITIES, type CityId } from '../../data/cities';

export interface MapCity {
  id: CityId;
  x: number;
  y: number;
  /** доля длины маршрута в точке города, 0…1 */
  at: number;
}

export interface MapData {
  viewBox: string;
  width: number;
  height: number;
  landPath: string;
  routePath: string;
  routeLength: number;
  /** меридианы через 15° и параллели через 10° */
  graticule: string;
  cities: MapCity[];
}

/** Географическая рамка карты: долгота 20–115°, широта 20–52° */
export const BBOX = { west: 20, east: 115, south: 20, north: 52 } as const;

const r1 = (n: number) => Math.round(n * 10) / 10;

export function buildMap(opts: { width: number; height: number }): MapData {
  const { width: W, height: H } = opts;
  const topo = land110 as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land) as FeatureCollection<Polygon | MultiPolygon> | Feature<Geometry>;

  const frame: Feature<Polygon> = {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [BBOX.west, BBOX.south],
          [BBOX.west, BBOX.north],
          [BBOX.east, BBOX.north],
          [BBOX.east, BBOX.south],
          [BBOX.west, BBOX.south],
        ],
      ],
    },
  };
  const projection = geoMercator()
    .fitExtent(
      [
        [0, 0],
        [W, H],
      ],
      frame,
    )
    .clipExtent([
      [-2, -2],
      [W + 2, H + 2],
    ]);
  const path = geoPath(projection).digits(1);
  const landPath = path(land) ?? '';

  const pts = CITIES.map((c) => {
    const p = projection([c.lon, c.lat]);
    if (!p) throw new Error(`city ${c.id} is outside the projection`);
    return { id: c.id, x: r1(p[0]), y: r1(p[1]) };
  });

  const routePath =
    line<{ x: number; y: number }>()
      .x((d) => d.x)
      .y((d) => d.y)
      .curve(curveCatmullRom.alpha(0.5))
      .digits(1)(pts) ?? '';

  const props = new svgPathProperties(routePath);
  const total = props.getTotalLength();
  const SAMPLES = 4000;
  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const len = (total * i) / SAMPLES;
    const p = props.getPointAtLength(len);
    return { len, x: p.x, y: p.y };
  });

  const cities: MapCity[] = pts.map((c) => {
    let best = samples[0]!;
    let bestD = Infinity;
    for (const s of samples) {
      const d = (s.x - c.x) ** 2 + (s.y - c.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return { ...c, at: Math.round((best.len / total) * 10000) / 10000 };
  });

  const grid: string[] = [];
  for (let lon = 30; lon < BBOX.east; lon += 15) {
    const a = projection([lon, BBOX.north]);
    const b = projection([lon, BBOX.south]);
    if (a && b) grid.push(`M${r1(a[0])} ${r1(a[1])}V${r1(b[1])}`);
  }
  for (let lat = 30; lat < BBOX.north; lat += 10) {
    const a = projection([BBOX.west, lat]);
    const b = projection([BBOX.east, lat]);
    if (a && b) grid.push(`M${r1(a[0])} ${r1(a[1])}H${r1(b[0])}`);
  }

  return {
    graticule: grid.join(''),
    viewBox: `0 0 ${W} ${H}`,
    width: W,
    height: H,
    landPath,
    routePath,
    routeLength: Math.round(total),
    cities,
  };
}
