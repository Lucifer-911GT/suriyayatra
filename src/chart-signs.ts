// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
/**
 * Internal helper shared by relations.ts and personal.ts. Not re-exported from index.ts.
 */
import { BODIES } from './astro.js';
import type { NatalChart } from './natal.js';
import type { ChartPointName } from './relations.js';

/** The sign of each chart point, or a RangeError for anything that is not a natalChart() result. */
export function chartSigns(chart: NatalChart): (p: ChartPointName) => number {
  const signs = new Map<ChartPointName, number>();
  try {
    if (typeof chart !== 'object' || chart === null || typeof chart.bodies !== 'object' || chart.bodies === null) throw new RangeError('');
    for (const p of ['ascendant', ...BODIES] as ChartPointName[]) {
      const point: unknown = p === 'ascendant' ? chart.ascendant : chart.bodies[p];
      const sign = typeof point === 'object' && point !== null ? (point as { sign?: unknown }).sign : undefined;
      if (typeof sign !== 'number' || !Number.isInteger(sign) || sign < 0 || sign > 11) throw new RangeError('');
      signs.set(p, sign);
    }
  } catch {
    throw new RangeError('Needs a natalChart() result with the ascendant and every body');
  }
  return (p) => signs.get(p)!;
}
