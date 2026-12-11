import { assert, test, readFileSync, createHash } from './node-builtins.mjs';
import { CLASSIFICATION_CONTRACT, classAt, classify, sigmoid, validateClassification } from '../../src/lib/playgrounds/ml/classification.ts';

const load = (path: string, bytes: number, hash: string) => {
  const body = readFileSync(new URL(path, import.meta.url));
  assert.equal(body.length, bytes);
  assert.equal(createHash('sha256').update(body).digest('hex'), hash);
  return JSON.parse(body.toString('utf8'));
};

const artifact = load('../../src/lib/playgrounds/ml/classification.json', 11888, 'bef06ec42c22c995a7c34897fdd0a194fb8548c51616d8f992e57cc4e9f13fc9');
const fixture = load('./reference/classification_contract_vectors.json', 12537, '36cbd8a7e5855351aa6902fb26ec2a8791b40bf7800aecf04a7c21b1d5384ea0');
const numbers: Record<string, number> = { NaN, Infinity, '-Infinity': -Infinity, integerOverflow: Number(10n ** 400n) };

function materialize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(materialize);
  if (!value || typeof value !== 'object') return value;
  if ('specialNumber' in value) return numbers[String(value.specialNumber)];
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, materialize(entry)]));
}

function mutated(name: string | undefined) {
  if (!name) return artifact;
  const copy = structuredClone(artifact);
  const models = copy.scenarios['com-sinal'].models;
  const logistic = models['logistic-regression'];
  switch (name) {
    case 'wrongVersion': copy.schemaVersion = 2; break;
    case 'missingModel': delete models['dummy-prior']; break;
    case 'wrongOrder': logistic.featureOrder.reverse(); break;
    case 'zeroScale': logistic.scales[0] = 0; break;
    case 'nonFiniteCoefficient': logistic.coefficients[0] = Infinity; break;
    case 'overflowPrediction': logistic.coefficients[0] = Number.MAX_VALUE; logistic.scales[0] = Number.MIN_VALUE; break;
    default: throw new Error(name);
  }
  return copy;
}

for (const vector of fixture.vectors) test('classification: ' + vector.id, () => {
  const actual = classify(mutated(vector.artifactMutation), vector.scenarioId, vector.modelId,
    materialize(vector.inputs), materialize(vector.threshold));
  const expected = vector.expected;
  if (!expected.ok || !actual.ok) {
    assert.deepEqual(actual, expected);
    return;
  }
  const { probability, ...envelope } = actual;
  const { probability: reference, ...referenceEnvelope } = expected;
  assert.deepEqual(envelope, referenceEnvelope);
  assert.ok(Math.abs(probability - reference) <= 1e-12, `${probability} vs ${reference}`);
});

test('classification reference and stable binary64 boundaries', () => {
  assert.equal(fixture.contractId, CLASSIFICATION_CONTRACT);
  assert.equal(fixture.artifactSha256, 'bef06ec42c22c995a7c34897fdd0a194fb8548c51616d8f992e57cc4e9f13fc9');
  assert.equal(fixture.schemaVersion, 1);
  assert.equal(fixture.vectors.length, 47);
  assert.ok(validateClassification(artifact));
  assert.equal(sigmoid(-1000), 0);
  assert.equal(sigmoid(1000), 1);
  assert.equal(sigmoid(0), 0.5);
  assert.equal(classAt(0.5, 0.5), 1);
  assert.equal(classAt(0.5, 0.5 + Number.EPSILON), 0);
});
