import type { Lang } from './facts';

export type CityId =
  'changan' | 'dunhuang' | 'kashgar' | 'samarkand' | 'bukhara' | 'merv' | 'baghdad' | 'constantinople';

export interface City {
  id: CityId;
  name: Record<Lang, string>;
  lat: number;
  lon: number;
  /** где стоит подпись относительно точки: подобрано так, чтобы соседние подписи не наезжали */
  label: 'n' | 's' | 'e' | 'w' | 'ne';
}

/** Города в порядке движения каравана — с востока на запад. Координаты приблизительные. */
export const CITIES: readonly City[] = [
  { id: 'changan', name: { ru: 'Чанъань', en: 'Chang’an', uz: 'Chanʼan' }, lat: 34.27, lon: 108.94, label: 's' },
  { id: 'dunhuang', name: { ru: 'Дуньхуан', en: 'Dunhuang', uz: 'Dunxuan' }, lat: 40.14, lon: 94.66, label: 'n' },
  { id: 'kashgar', name: { ru: 'Кашгар', en: 'Kashgar', uz: 'Qashqar' }, lat: 39.47, lon: 75.99, label: 's' },
  { id: 'samarkand', name: { ru: 'Самарканд', en: 'Samarkand', uz: 'Samarqand' }, lat: 39.65, lon: 66.96, label: 'ne' },
  { id: 'bukhara', name: { ru: 'Бухара', en: 'Bukhara', uz: 'Buxoro' }, lat: 39.77, lon: 64.42, label: 'w' },
  { id: 'merv', name: { ru: 'Мерв', en: 'Merv', uz: 'Marv' }, lat: 37.66, lon: 62.19, label: 'w' },
  { id: 'baghdad', name: { ru: 'Багдад', en: 'Baghdad', uz: 'Bagʻdod' }, lat: 33.31, lon: 44.36, label: 's' },
  {
    id: 'constantinople',
    name: { ru: 'Константинополь', en: 'Constantinople', uz: 'Konstantinopol' },
    lat: 41.01,
    lon: 28.98,
    label: 'n',
  },
];
