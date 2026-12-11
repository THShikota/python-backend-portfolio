import { assert, test, readFileSync } from './node-builtins.mjs';
import { classify } from '../../src/lib/playgrounds/ml/classification.ts';
import { assessThreshold } from '../../src/lib/playgrounds/ml/threshold.ts';
import { axisTicks } from '../../src/lib/playgrounds/ml/chart.ts';
import { validateVisualArtifact, type VisualArtifact } from '../../src/lib/playgrounds/ml/visual-data.ts';
import { confusionSummary, decisionCopy } from '../../src/components/playgrounds/client/ml-result.ts';
import { classificationChart, explorationCharts, regressionChart } from '../../src/components/playgrounds/client/ml-chart-models.ts';
import { graphics, label } from '../../src/components/playgrounds/ml-copy.ts';
import { chartGuides, glossary } from '../../src/components/playgrounds/ml-guidance.ts';

const read = (name: string) => JSON.parse(readFileSync(new URL('../../src/lib/playgrounds/ml/' + name, import.meta.url), 'utf8'));
const artifact = read('classification.json');
const visual: VisualArtifact = read('visualizations.json');
const profile = { idade: 48, peso: 78.5, altura: 173.5, genero: 'M' };

test('threshold reversal preserves the official profile probability and updates the holdout', () => {
  assert.ok(validateVisualArtifact(visual));
  const rows = visual.classification['com-sinal'].models['logistic-regression'].thresholdCounts.rows;
  const output = [0.5, 0.3, 0.5].map(t => classify(artifact, 'com-sinal', 'logistic-regression', profile, t));
  assert.deepEqual(output.map(r => r.ok && r.classId), [0, 1, 0]);
  assert.ok(output.every(r => r.ok && Math.abs(r.probability - 0.4509046069079322) <= 1e-12));
  assert.equal(new Set(output.map(r => r.ok && r.probability)).size, 1);
  const metrics = [0.5, 0.3, 0.5].map(t => assessThreshold(rows, t));
  assert.deepEqual(metrics[0], metrics[2]);
  assert.deepEqual(metrics.map(m => [m.tn, m.fp, m.fn, m.tp]), [[164, 69, 67, 200], [84, 149, 17, 250], [164, 69, 67, 200]]);
  assert.deepEqual(confusionSummary(metrics[0]), { correct: 364, incorrect: 136, total: 500, correctRate: 364 / 500, incorrectRate: 136 / 500 });
  assert.deepEqual(confusionSummary(metrics[1]), { correct: 334, incorrect: 166, total: 500, correctRate: 334 / 500, incorrectRate: 166 / 500 });
  assert.equal(metrics[1].precision, 250 / 399);
  assert.equal(metrics[1].recall, 250 / 267);
  assert.equal(metrics[1].specificity, 84 / 233);
  assert.equal(metrics[1].f1, 500 / 666);
});
test('classification copy localizes the positive probability, exact tie and rounded ambiguity', () => {
  const pt = decisionCopy(0.4509046069079322, 0.5, false);
  const en = decisionCopy(0.4509046069079322, 0.3, true);
  assert.equal(pt.displayed, '45,09%');
  assert.equal(en.displayed, '45.09%');
  assert.match(pt.announcement, /classe positiva: 45,09%.*negativa/);
  assert.match(en.announcement, /positive class: 45\.09%.*positive class/);
  assert.match(decisionCopy(0.5, 0.5, true).explanation, /exactly equals/);
  assert.match(decisionCopy(0.5, 0.5 + Number.EPSILON, false).detail, /arredondados coincidem.*0,5000000000000002/);
  assert.match(decisionCopy(0.5, 0, true).outcome, /positive/);
  assert.match(decisionCopy(0.5, 1, true).outcome, /negative/);
  for (const copy of [pt, en]) assert.doesNotMatch(copy.announcement + copy.explanation, /diabetes|diagnóstico|medical risk/i);
});
test('empty matrix carries unavailable rates and the inherited threshold contract defines zero-denominator metrics', () => {
  const summary = confusionSummary(assessThreshold([], 0.5));
  assert.deepEqual(summary, { correct: 0, incorrect: 0, total: 0, correctRate: null, incorrectRate: null });
  assert.equal(assessThreshold([], 0.5).precision, 0);
});
test('count ticks are integers and signed domains retain zero and negative values', () => {
  assert.deepEqual(axisTicks([0, 3], true), [0, 1, 2, 3]);
  assert.deepEqual(axisTicks([0, 402], true), [0, 200, 400]);
  assert.deepEqual(axisTicks([-1, 1]), [-1, -0.5, 0, 0.5, 1]);
  assert.ok(axisTicks([48, 124]).every(t => t >= 48 && t <= 124));
});
test('target correlation binds official coefficients to real bilingual attribute names', () => {
  const data = visual.exploration.classification['com-sinal'];
  for (const en of [false, true]) {
    const chart = explorationCharts(data, 'target', 'peso', 'peso', 'imc', en, 'com-sinal')[0];
    const values = Object.entries(data.correlation.withTarget).filter(([key]) => key !== data.correlation.target);
    assert.deepEqual(chart.diverging, values.map(([key, value]) => ({ label: label(en, key), value })));
    assert.equal(explorationCharts(data, 'features', 'altura', 'peso', 'imc', en, 'com-sinal')[1].x, label(en, 'altura'));
  }
});
test('precision–recall and calibration render official observations without interpolating missing points', () => {
  const data = visual.classification['com-sinal'];
  const pr = classificationChart(data, 'pr', 'logistic-regression', 0.5, true);
  const dummy = pr.series?.find(s => s.name === 'DummyClassifier (prior)');
  assert.equal(dummy?.kind, 'points');
  assert.equal(dummy?.points.length, data.models['dummy-prior'].precisionRecall.recall.length);
  const calibration = classificationChart(data, 'calibration', 'dummy-prior', 0.5, true);
  assert.equal(calibration.series?.[0].kind, 'points');
  assert.equal(calibration.series?.[0].points.length, 1);
  assert.equal(calibration.table?.rows.length, 10);
});
test('each visualization and glossary entry has an equivalent contextual explanation', () => {
  for (const area of Object.values(graphics)) for (const [id] of area) {
    assert.ok(chartGuides[id][0].length > 30);
    assert.ok(chartGuides[id][1].length > 30);
  }
  assert.equal(glossary.length, 32);
});
test('changing scenario and model reads different official metrics', () => {
  const a = classify(artifact, 'sem-sinal', 'dummy-prior', profile);
  const b = classify(artifact, 'com-sinal', 'logistic-regression', profile);
  assert.ok(a.ok && b.ok);
  if (a.ok && b.ok) assert.notEqual(a.probability, b.probability);
  const noSignal = regressionChart(visual.regression['sem-sinal'], 'r2', 'linear-multivariada', false, 'r2');
  const signal = regressionChart(visual.regression['com-sinal'], 'r2', 'linear-multivariada', false, 'r2');
  assert.notDeepEqual(noSignal.table?.rows, signal.table?.rows);
});
