import type { Day, DrinkEntry } from './types';

export const DRINKS = [
  { id: 'water', label: 'Water' }, { id: 'coffee', label: 'Coffee' }, { id: 'tea', label: 'Tea' },
  { id: 'juice', label: 'Juice' }, { id: 'soda', label: 'Soda' }, { id: 'alcohol', label: 'Alcohol' },
];
export const AMOUNTS = [50, 100, 200, 250, 330, 500];
export const drinkLabel = (d: DrinkEntry) => DRINKS.find((x) => x.id === d.kind)?.label ?? d.kind;

/** The two totals of the day in ml: water, and every other drink. */
export function drinkTotals(day: Day): { water: number; other: number } {
  const sum = (list: DrinkEntry[]) => list.reduce((n, d) => n + d.ml, 0);
  return { water: sum(day.drinks.filter((d) => d.kind === 'water')), other: sum(day.drinks.filter((d) => d.kind !== 'water')) };
}
/** 750 ml, 1 L, 1.25 L */
export const volume = (ml: number) => (ml < 1000 ? `${Math.round(ml)} ml` : `${Number((ml / 1000).toFixed(2))} L`);
