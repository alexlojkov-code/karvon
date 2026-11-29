import type { Scene } from './types';
import { prologue } from '../../components/scenes/00-prologue/prologue';
import { road } from '../../components/scenes/01-road/road';
import { marakanda } from '../../components/scenes/02-marakanda/marakanda';
import { goods } from '../../components/scenes/03-goods/goods';
import { paper } from '../../components/scenes/04-paper/paper';
import { timur } from '../../components/scenes/05-timur/timur';
import { ulugbek } from '../../components/scenes/06-ulugbek/ulugbek';
import { registan } from '../../components/scenes/07-registan/registan';
import { epilogue } from '../../components/scenes/08-epilogue/epilogue';

/** Все сцены лонгрида. Порядок инициализации задаёт DOM, а не этот список. */
export const scenes: readonly Scene[] = [prologue, road, marakanda, goods, paper, timur, ulugbek, registan, epilogue];
