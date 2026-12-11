import { probability } from './classification.ts';

export type ThresholdRow = [score: number, negatives: number, positives: number];
export const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function assessThreshold(rows: readonly ThresholdRow[], threshold: number) {
  if (!probability(threshold)) throw new RangeError('Invalid classification threshold');
  let tn = 0, fp = 0, fn = 0, tp = 0;
  for (const [score, negative, positive] of rows) {
    if (score >= threshold) {
      fp += negative;
      tp += positive;
    } else {
      tn += negative;
      fn += positive;
    }
  }
  const rate = (a: number, b: number) => b === 0 ? 0 : a / b;
  const recall = rate(tp, tp + fn);
  const specificity = rate(tn, tn + fp);
  return {
    tn, fp, fn, tp, total: tn + fp + fn + tp,
    accuracy: rate(tn + tp, tn + fp + fn + tp),
    balancedAccuracy: (recall + specificity) / 2,
    precision: rate(tp, tp + fp), recall, specificity,
    f1: rate(2 * tp, 2 * tp + fp + fn),
  };
}
