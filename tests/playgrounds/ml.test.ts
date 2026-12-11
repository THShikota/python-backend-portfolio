import { assert, createHash, readFileSync, test } from './node-builtins.mjs';
import { bmi, ML_CONTRACT, predict, validateArtifact } from '../../src/lib/playgrounds/ml/contract.ts';
import { manifest } from './reference.ts';

type Result = ReturnType<typeof predict>;
type Vector = {
  id: string; scenarioId: unknown; modelId: unknown; inputs: unknown;
  expected: Result; expectedImc?: number; inputKeyOrder?: string[]; artifactMutation?: string;
};

function verified(path: string, bytes: number, sha256: string) {
  const file = readFileSync(new URL(path, import.meta.url));
  if (file.length !== bytes || createHash('sha256').update(file).digest('hex') !== sha256) throw new Error('Invalid ML fixture provenance: ' + path);
  return JSON.parse(file.toString('utf8'));
}
const artifactHash = '74113ee8838f4b4e8c8b15cabb04dd03f81ee56eb0d875b580eb2ce9f006fa87';
const fixtureHash = '304571e4642a5be20101c99a541218e70134e38a911e8861972c5d16f35df0d8';
const artifact = verified('../../src/lib/playgrounds/ml/models.json', 18918, artifactHash);
const fixture = verified('./reference/ml_contract_vectors.json', 25913, fixtureHash) as {
  artifact: { path: string; sha256: string }; contractId: string; schemaVersion: number; vectors: Vector[];
};

test('ML reference provenance and coverage', () => {
  assert.equal(fixture.contractId, ML_CONTRACT);
  assert.equal(fixture.schemaVersion, 1);
  assert.deepEqual(fixture.artifact, { path: 'artifacts/models.json', sha256: artifactHash });
  assert.ok(validateArtifact(artifact));
  assert.equal(fixture.vectors.length, 67);
  assert.equal(fixture.vectors.filter(item => item.expected.ok).length, 26);
  assert.equal(fixture.vectors.filter(item => 'expectedImc' in item).length, 12);
  assert.equal(manifest.ml.artifact.sha256, artifactHash);
  assert.equal(manifest.ml.fixture.sha256, fixtureHash);
});

function mutate(mutation: string) {
  const changed = structuredClone(artifact);
  const model = changed.scenarios['com-sinal'].models['linear-multivariada'];
  switch (mutation) {
    case 'wrongVersion': changed.schemaVersion = 2; break;
    case 'wrongDimensions': model.coefficients.pop(); break;
    case 'wrongOrder': model.transformedFeatures.reverse(); break;
    case 'missingMetadata': delete changed.code; break;
    case 'nonFiniteCoefficient': model.coefficients[0] = Infinity; break;
    case 'overflowPrediction': model.coefficients[0] = 1e308; break;
    default: throw new Error('Unknown fixture mutation: ' + mutation);
  }
  return changed;
}

function materialize(value: unknown) {
  if (value && typeof value === 'object' && 'specialNumber' in value) {
    const tag = value.specialNumber;
    if (tag === 'integerOverflow') return Infinity;
    if (typeof tag === 'string' && ['NaN', 'Infinity', '-Infinity', '1e400'].includes(tag)) return Number(tag);
    throw new Error('Unknown fixture marker');
  }
  return value;
}

for (const vector of fixture.vectors) {
  test('ML contract: ' + vector.id, () => {
    const original = vector.inputs;
    const source = original as Record<string, unknown>;
    const inputs = original && typeof original === 'object' && !Array.isArray(original)
      ? Object.fromEntries((vector.inputKeyOrder ?? Object.keys(source)).map(key => [key, materialize(source[key])]))
      : original;
    if ('expectedImc' in vector) assert.equal(bmi(Number(source.peso), Number(source.altura)), vector.expectedImc);
    const observed = predict(vector.artifactMutation ? mutate(vector.artifactMutation) : artifact, vector.scenarioId, vector.modelId, inputs);
    if (!vector.expected.ok || !observed.ok) {
      assert.deepEqual(observed, vector.expected);
      return;
    }
    const { prediction: actual, ...envelope } = observed;
    const { prediction: expected, ...expectedEnvelope } = vector.expected;
    assert.deepEqual(envelope, expectedEnvelope);
    assert.ok(Math.abs(actual - expected) <= Math.max(1e-10, 1e-12 * Math.abs(expected)));
  });
}

test('ML rejects inconsistent fold counts and metric metadata before parameters', () => {
  const changed = structuredClone(artifact);
  changed.scenarios['com-sinal'].foldSizes[0].validation--;
  assert.equal(validateArtifact(changed), false);
  changed.scenarios['com-sinal'].foldSizes[0].validation++;
  changed.scenarios['sem-sinal'].baseline.metrics.test.mae = -1;
  assert.equal(validateArtifact(changed), false);
});

test('ML reports extras in Unicode code-point order and checks missing fields first', () => {
  const inputs = { peso: 80, altura: 170, '\u{10000}': 1, '\ue000': 2 };
  assert.deepEqual(predict(artifact, 'com-sinal', 'linear-imc', inputs),
    { ok: false, error: { code: 'UNEXPECTED_FIELD', field: '\ue000' } });
  assert.deepEqual(predict(artifact, 'com-sinal', 'linear-multivariada', inputs),
    { ok: false, error: { code: 'MISSING_FIELD', field: 'idade' } });
});
