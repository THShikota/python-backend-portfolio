import { assert, test, readFileSync, createHash } from './node-builtins.mjs';
import { AREAS, VISUAL_CONTRACT, readVisualResource, validateVisualArtifact, visualResource } from '../../src/lib/playgrounds/ml/visual-data.ts';
import { assessThreshold } from '../../src/lib/playgrounds/ml/threshold.ts';
import { chartDomains, extent, indexed, paired } from '../../src/lib/playgrounds/ml/chart.ts';
import { alternateHref } from '../../src/lib/locale.ts';
import { graphics } from '../../src/components/playgrounds/ml-copy.ts';

const bytes = readFileSync(new URL('../../src/lib/playgrounds/ml/visualizations.json', import.meta.url));
const source = JSON.parse(bytes.toString('utf8'));
if (!validateVisualArtifact(source)) throw new Error('Invalid official visualization fixture');

test('visualizations are pinned and all three deterministic resources round trip without dropping data', () => {
  assert.equal(bytes.length, 289483);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'ddba722263820596dd6bd5472eb0c0cf95594eef1ecb3fa9b4d05b4e7911ec29');
  for (const area of AREAS) {
    const derived = JSON.parse(JSON.stringify(visualResource(source, area)));
    assert.equal(derived.contractId, VISUAL_CONTRACT);
    assert.deepEqual(readVisualResource(area, derived), source[area]);
    assert.throws(() => readVisualResource(area, { ...derived, area: 'unrelated' }));
  }
});

test('visualization validation rejects permutations that break aligned data and counts', () => {
  const mutations = [
    (a: typeof source) => { a.exploration.regression['com-sinal'].scatter.rows.pop(); },
    (a: typeof source) => { a.exploration.regression['sem-sinal'].histograms.imc.counts[0]++; },
    (a: typeof source) => { a.regression['com-sinal'].models['linear-imc'].residual[0] += 1; },
    (a: typeof source) => { a.classification['com-sinal'].models['dummy-prior'].calibration[0].count++; },
    (a: typeof source) => { a.classification['com-sinal'].models['logistic-regression'].thresholdCounts.rows[0][0] = -1; },
  ];
  for (const mutate of mutations) {
    const copy = structuredClone(source);
    mutate(copy);
    assert.equal(validateVisualArtifact(copy), false);
  }
});

test('holdout counts match the exported matrix at the default threshold and preserve support at extremes', () => {
  for (const scenario of Object.values(source.classification)) for (const model of Object.values(scenario.models)) {
    const rows = model.thresholdCounts.rows;
    const { tn, fp, fn, tp, total } = assessThreshold(rows, 0.5);
    assert.deepEqual([[tn, fp], [fn, tp]], model.metrics.test.confusionMatrix);
    assert.equal(total, 500);
    const all = assessThreshold(rows, 0);
    assert.equal(all.tp + all.fp, total);
    const none = assessThreshold(rows, 1);
    assert.equal(none.tn + none.fn, total);
    assert.equal(all.fp, tn + fp);
    assert.equal(none.fn, fn + tp);
  }
});

test('exact ties, degenerate classes and zero-denominator metrics', () => {
  const tied = assessThreshold([[0.5, 2, 3], [0.2, 4, 1]], 0.5);
  assert.deepEqual([tied.tn, tied.fp, tied.fn, tied.tp], [4, 2, 1, 3]);
  assert.equal(tied.accuracy, 0.7);
  assert.equal(tied.precision, 0.6);
  assert.equal(tied.recall, 0.75);
  assert.equal(tied.f1, 2 / 3);
  assert.equal(assessThreshold([[0.5, 2, 3]], 0.5 + Number.EPSILON).tp, 0);
  assert.equal(assessThreshold([[0.2, 4, 0]], 0.5).recall, 0);
  assert.equal(assessThreshold([], 0.5).balancedAccuracy, 0);
  assert.throws(() => assessThreshold([], NaN));
});

test('chart transforms preserve alignment, histogram edges and negative values', () => {
  assert.deepEqual(paired([1, 2], [3, -4]), [[1, 3], [2, -4]]);
  assert.deepEqual(extent([2, 2], true), [0, 2]);
  assert.deepEqual(chartDomains({ title: 'bins', series: [{ name: 'real edges', kind: 'bars', points: paired([1, 4], [-1, 3]), edges: [0, 2, 6] }] }), { x: [0, 6], y: [-1, 3] });
  assert.deepEqual(chartDomains({ title: 'rank', categories: ['a', 'b'], series: [{ name: 'rank', kind: 'bars', points: indexed([2, 3]) }] }), { x: [-0.5, 1.5], y: [0, 3] });
  assert.equal(source.exploration.regression['sem-sinal'].scatter.sampling.visualCount, 240);
});

test('all 19 visualizations have unique identifiers within an area and bilingual labels', () => {
  assert.deepEqual(AREAS.map(area => graphics[area].length), [6, 7, 6]);
  for (const area of AREAS) {
    assert.equal(new Set(graphics[area].map(([id]) => id)).size, graphics[area].length);
    for (const [, pt, en] of graphics[area]) { assert.ok(pt && en); assert.notEqual(pt, en); }
  }
  assert.equal(alternateHref('/projetos/scikit-learn-model/'), '/en/projetos/scikit-learn-model/');
});

test('evolution manifest records the exact Python revision, CI and newly imported bytes', () => {
  const manifest = JSON.parse(readFileSync(new URL('./reference/manifest.json', import.meta.url), 'utf8'));
  const evolution = manifest.mlEvolution;
  assert.equal(evolution.revision, '22a11d2b877c15cd18af6642d9ae2b95011cd2fe');
  assert.equal(evolution.ciRun, '48548901957');
  for (const ref of Object.values(evolution.references) as {localPath:string; sourcePath:string; bytes:number; sha256:string}[]) {
    const raw = readFileSync(new URL('../../' + ref.localPath, import.meta.url));
    assert.equal(raw.length, ref.bytes);
    assert.equal(createHash('sha256').update(raw).digest('hex'), ref.sha256);
    assert.match(ref.sourcePath, /^(artifacts|tests\/fixtures)\//);
  }
});
