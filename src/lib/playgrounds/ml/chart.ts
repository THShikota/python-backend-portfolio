export type Point = readonly [x: number, y: number];
export type Series = { name: string; kind: 'points' | 'line' | 'bars'; points: readonly Point[]; edges?: number[]; reference?: boolean; marker?: 'square' };
export type Cell = string | number | null;
export interface Chart {
  title: string;
  note?: string;
  x?: string;
  y?: string;
  xDomain?: Point;
  yDomain?: Point;
  integerX?: boolean;
  integerY?: boolean;
  diverging?: readonly { label: string; value: number | null }[];
  confusion?: { tn: number; fp: number; fn: number; tp: number };
  categories?: string[];
  series?: Series[];
  vertical?: { value: number; label: string };
  heatmap?: (number | null)[][];
  table?: { columns: string[]; rows: readonly (readonly Cell[])[] };
}

export const paired = (x: readonly number[], y: readonly number[]): Point[] => x.map((value, i) => [value, y[i]]);
export const indexed = (values: readonly number[]): Point[] => values.map((value, i) => [i, value]);

export function axisTicks([min, max]: Point, integer = false): number[] {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return [];
  const rawStep = span / 4;
  const unit = 10 ** Math.floor(Math.log10(rawStep));
  const nice = [1, 2, 2.5, 5, 10].find(n => n * unit >= rawStep) ?? 10;
  const step = integer ? Math.max(1, Math.ceil(nice * unit)) : nice * unit;
  if (!Number.isFinite(step) || step <= 0) return [min, max];
  const ticks: number[] = [];
  for (let i = Math.ceil(min / step); i <= Math.floor(max / step); i++) ticks.push(Number((i * step).toPrecision(14)));
  return ticks;
}

export function extent(values: readonly number[], zero = false): Point {
  let low = zero ? 0 : Infinity;
  let high = zero ? 0 : -Infinity;
  for (const value of values) { low = Math.min(value, low); high = Math.max(value, high); }
  if (!Number.isFinite(low) || !Number.isFinite(high)) return [0, 1];
  if (low === high) {
    const pad = Math.abs(low) * 0.1 || 1;
    return [low - pad, high + pad];
  }
  return [low, high];
}

export function chartDomains(chart: Chart): { x: Point; y: Point } {
  const series = chart.series ?? [];
  const xValues = series.flatMap(s => s.edges ?? s.points.map(p => p[0]));
  const yValues = series.flatMap(s => s.points.map(p => p[1]));
  const y = chart.yDomain ?? extent(yValues, series.some(s => s.kind === 'bars'));
  const x = chart.xDomain ?? (chart.categories ? [-0.5, chart.categories.length - 0.5] : extent(xValues));
  return { x, y };
}
