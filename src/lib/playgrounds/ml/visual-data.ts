import { CLASSIFICATION_CONTRACT, CLASS_MODELS, SYNTHETIC_NOTICE, exactKeys, finite, probability, record, type ClassModel } from './classification.ts';
import { ML_CONTRACT, MODELS, SCENARIOS, type Model, type Scenario, type Score } from './contract.ts';
import { assessThreshold, count, type ThresholdRow } from './threshold.ts';

export const AREAS = ['exploration', 'regression', 'classification'] as const;
export const ATTRIBUTES = ['idade', 'peso', 'altura', 'imc'] as const;
export const REG_MODELS = ['baseline-media', ...MODELS] as const;
export const VISUAL_CONTRACT = 'scikit-learn-model-5.4.C-visualizations';
export const STABLE_METRICS = ['rocAuc', 'averagePrecision', 'brier'] as const;
export type Area = typeof AREAS[number];
type Attribute = typeof ATTRIBUTES[number];
export type RegModel = Model | 'baseline-media';
export type Experiment = Exclude<Area, 'exploration'>;
type Partition<T> = Record<Scenario, T>;
interface Split { count: number; partition: string; positionsSha256: string; seed: number }
interface Sampling { method: string; populationCount: number; visualCount: number; seed?: number }
interface Histogram { counts: number[]; edges: number[] }
export interface Exploration {
  split: Split;
  categoryCounts: { F: number; M: number };
  correlation: { categoryEncoding: { F: 0; M: 1 }; columns: string[]; method: 'pearson'; target: string; values: (number | null)[][]; withTarget: Record<string, number | null> };
  scatter: { columns: string[]; rows: (number | string)[][]; sampling: Sampling };
  histograms: Record<Attribute, Histogram>;
}
export interface RegSeries {
  split: Split; sampling: Sampling; observed: number[]; imc: number[];
  imcFit: { x: number[]; prediction: number[] };
  models: Record<RegModel, { prediction: number[]; residual: number[]; residualHistogram: Histogram; metrics: { test: Score; cvMean: Score; cvSampleStd: Score; folds: Score[] } }>;
}
export interface ClassSeries {
  split: Split; sampling: Sampling; classOrder: [0, 1]; classLabels: string[];
  models: Record<ClassModel, {
    calibration: { count: number; lower: number; upper: number; meanProbability: number | null; observedFraction: number | null }[];
    distribution: { edges: number[]; countsByClass: [number[], number[]] };
    metrics: { test: Record<typeof STABLE_METRICS[number], number> & { confusionMatrix: [[number, number], [number, number]] } };
    precisionRecall: { precision: number[]; recall: number[]; threshold: (number | null)[] };
    roc: { fpr: number[]; tpr: number[]; threshold: (number | null)[] };
    thresholdCounts: { columns: string[]; rows: ThresholdRow[] };
  }>;
}
export type AreaData = {
  exploration: Record<Experiment, Partition<Exploration>>;
  regression: Partition<RegSeries>;
  classification: Partition<ClassSeries>;
};
export interface VisualArtifact extends AreaData {
  axes: Record<string, { label: string; unit: string | null }>;
  seriesAxes: Record<string, string[]>;
}
export type VisualResource<K extends Area> = { schemaVersion: 1; contractId: typeof VISUAL_CONTRACT; area: K; data: AreaData[K] };

const digest = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const list = <T>(v: unknown, item: (e: unknown) => e is T, size?: number): v is T[] =>
  Array.isArray(v) && (size === undefined || v.length === size) && Array.from(v).every(item);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const nullableProbability = (v: unknown): v is number | null => v === null || probability(v);
const correlation = (v: unknown): v is number | null => v === null || (finite(v) && Math.abs(v) <= 1);
const ascending = (v: number[]) => v.every((value, i) => i === 0 || value > v[i - 1]);
const histogram = (v: unknown, n: number) => record(v) && list(v.counts, count, 10) && sum(v.counts) === n
  && list(v.edges, finite, 11) && ascending(v.edges);
const split = (v: unknown, partition: string): v is Split => record(v) && v.partition === partition
  && count(v.count) && v.count > 0 && count(v.seed) && digest(v.positionsSha256);
const sample = (v: unknown, n: number, expected: number) =>
  record(v) && v.populationCount === n && v.visualCount === expected && text(v.method);
const score = (v: unknown): v is Score => record(v) && finite(v.r2) && finite(v.mae) && v.mae >= 0 && finite(v.rmse) && v.rmse >= 0;

function eda(v: unknown, experiment: Experiment) {
  if (!record(v) || !split(v.split, 'train')) return false;
  const n = v.split.count;
  if (!exactKeys(v.categoryCounts, ['F', 'M']) || !count(v.categoryCounts.F) || !count(v.categoryCounts.M)
    || v.categoryCounts.F + v.categoryCounts.M !== n || !exactKeys(v.histograms, ATTRIBUTES)
    || !Object.values(v.histograms).every(h => histogram(h, n))) return false;
  const c = v.correlation;
  const s = v.scatter;
  const target = experiment === 'regression' ? 'alvo_sintetico' : 'classe';
  return record(c) && c.method === 'pearson' && c.target === target
    && exactKeys(c.categoryEncoding, ['F', 'M']) && c.categoryEncoding.F === 0 && c.categoryEncoding.M === 1
    && list(c.columns, text, 6) && [...ATTRIBUTES, 'genero_M', target].every(k => (c.columns as string[]).includes(k))
    && Array.isArray(c.values) && c.values.length === 6 && c.values.every(row => list(row, correlation, 6))
    && exactKeys(c.withTarget, c.columns) && Object.values(c.withTarget).every(correlation)
    && record(s) && list(s.columns, text, 6) && [...ATTRIBUTES, 'genero', target].every(k => (s.columns as string[]).includes(k))
    && Array.isArray(s.rows) && s.rows.length === 240 && s.rows.every(row => Array.isArray(row) && row.length === 6
      && (s.columns as string[]).every((key, i) => key === 'genero' ? row[i] === 'F' || row[i] === 'M' : finite(row[i])))
    && sample(s.sampling, n, s.rows.length) && record(s.sampling) && count(s.sampling.seed);
}

function regression(v: unknown) {
  if (!record(v) || !split(v.split, 'test')) return false;
  const n = v.split.count;
  if (!sample(v.sampling, n, n) || !list(v.observed, finite, n) || !list(v.imc, finite, n)
    || !record(v.imcFit) || !list(v.imcFit.x, finite, 2) || !list(v.imcFit.prediction, finite, 2)
    || !exactKeys(v.models, REG_MODELS)) return false;
  const observed = v.observed;
  return Object.values(v.models).every(m => record(m) && list(m.prediction, finite, n) && list(m.residual, finite, n)
    && m.prediction.every((y, i) => observed[i] - y === (m.residual as number[])[i]) && histogram(m.residualHistogram, n)
    && record(m.metrics) && score(m.metrics.test) && score(m.metrics.cvMean) && score(m.metrics.cvSampleStd) && list(m.metrics.folds, score, 5));
}

function thresholdRow(row: unknown): row is ThresholdRow {
  return Array.isArray(row) && row.length === 3 && probability(row[0]) && count(row[1]) && count(row[2]) && row[1] + row[2] > 0;
}

function curve(v: unknown, x: string, y: string) {
  return record(v) && list(v[x], probability) && v[x].length >= 2 && list(v[y], probability, v[x].length)
    && list(v.threshold, nullableProbability, v[x].length);
}

function classification(v: unknown) {
  if (!record(v) || !split(v.split, 'test') || !Array.isArray(v.classOrder) || v.classOrder.length !== 2
    || v.classOrder[0] !== 0 || v.classOrder[1] !== 1 || !list(v.classLabels, text, 2) || !exactKeys(v.models, CLASS_MODELS)) return false;
  const n = v.split.count;
  return sample(v.sampling, n, n) && Object.values(v.models).every(m => {
    if (!record(m) || !curve(m.roc, 'fpr', 'tpr') || !curve(m.precisionRecall, 'recall', 'precision')
      || !record(m.distribution) || !list(m.distribution.edges, probability, 11) || !ascending(m.distribution.edges)
      || !Array.isArray(m.distribution.countsByClass) || m.distribution.countsByClass.length !== 2
      || !m.distribution.countsByClass.every(c => list(c, count, 10))
      || !Array.isArray(m.calibration) || m.calibration.length !== 10 || !record(m.thresholdCounts)
      || !list(m.thresholdCounts.rows, thresholdRow) || !record(m.metrics) || !record(m.metrics.test)) return false;
    const rows = m.thresholdCounts.rows;
    const totals = assessThreshold(rows, 0.5);
    const { tn, fp, fn, tp } = totals;
    const matrix = m.metrics.test.confusionMatrix;
    const [neg, pos] = m.distribution.countsByClass as [number[], number[]];
    return totals.total === n && new Set(rows.map(row => row[0])).size === rows.length
      && sum(neg) === tn + fp && sum(pos) === fn + tp
      && JSON.stringify(matrix) === JSON.stringify([[tn, fp], [fn, tp]])
      && STABLE_METRICS.every(k => probability((m.metrics as { test: Record<string, unknown> }).test[k]))
      && m.calibration.every((bin, i) => record(bin) && count(bin.count)
        && bin.lower === (m.distribution as ClassSeries['models'][ClassModel]['distribution']).edges[i]
        && bin.upper === (m.distribution as ClassSeries['models'][ClassModel]['distribution']).edges[i + 1]
        && (bin.count ? probability(bin.meanProbability) && probability(bin.observedFraction) : bin.meanProbability === null && bin.observedFraction === null))
      && sum(m.calibration.map(bin => Number(bin.count))) === n;
  });
}

const partition = (v: unknown, validate: (s: unknown) => boolean) =>
  exactKeys(v, SCENARIOS) && SCENARIOS.every(k => validate(v[k]));

export function validArea<K extends Area>(area: K, data: unknown): data is AreaData[K] {
  switch (area) {
    case 'exploration': return exactKeys(data, ['regression', 'classification'])
      && partition(data.regression, v => eda(v, 'regression')) && partition(data.classification, v => eda(v, 'classification'));
    case 'regression': return partition(data, regression);
    case 'classification': return partition(data, classification);
  }
}

export function validateVisualArtifact(v: unknown): v is VisualArtifact {
  if (!record(v) || v.schemaVersion !== 1 || v.contractId !== VISUAL_CONTRACT || v.notice !== SYNTHETIC_NOTICE
    || !record(v.provenance) || !record(v.axes) || !record(v.seriesAxes)) return false;
  const { provenance, axes, seriesAxes } = v;
  return record(provenance.regression) && provenance.regression.contractId === ML_CONTRACT
    && provenance.regression.artifactSha256 === '74113ee8838f4b4e8c8b15cabb04dd03f81ee56eb0d875b580eb2ce9f006fa87'
    && record(provenance.classification) && provenance.classification.contractId === CLASSIFICATION_CONTRACT
    && provenance.classification.artifactSha256 === 'bef06ec42c22c995a7c34897fdd0a194fb8548c51616d8f992e57cc4e9f13fc9'
    && Object.values(axes).every(a => record(a) && text(a.label) && (a.unit === null || text(a.unit)))
    && Object.values(seriesAxes).every(a => list(a, text, 2) && a.every(k => Object.hasOwn(axes, k) || k === 'selectedField' || k === 'metric'))
    && AREAS.every(area => validArea(area, v[area]));
}

export function visualResource<K extends Area>(source: VisualArtifact, area: K): VisualResource<K> {
  return { schemaVersion: 1, contractId: VISUAL_CONTRACT, area, data: source[area] };
}

export function readVisualResource<K extends Area>(area: K, v: unknown): AreaData[K] {
  if (!record(v) || v.schemaVersion !== 1 || v.contractId !== VISUAL_CONTRACT || v.area !== area || !validArea(area, v.data)) {
    throw new Error('Invalid visualization resource');
  }
  return v.data;
}
