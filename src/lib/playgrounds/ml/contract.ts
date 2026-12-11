export const ML_CONTRACT = 'scikit-learn-model-5.2.3.B';
export const SCENARIOS = ['sem-sinal', 'com-sinal'] as const;
export const MODELS = ['linear-multivariada', 'linear-imc'] as const;
export type Scenario = typeof SCENARIOS[number];
export type Model = typeof MODELS[number];

const schema = {
  'linear-multivariada': {
    fields: ['idade', 'peso', 'altura', 'genero'],
    features: ['idade', 'peso', 'altura', 'genero_M'],
    domains: ['idade', 'peso', 'altura'],
    transformation: 'one-hot-drop-first-v1',
  },
  'linear-imc': {
    fields: ['peso', 'altura'],
    features: ['imc'],
    domains: ['peso', 'altura', 'imc'],
    transformation: 'bmi-binary64-v1',
  },
} as const;

type RecordValue = Record<string, unknown>;
const object = (value: unknown): value is RecordValue =>
  value !== null && typeof value === 'object' && [null, Object.prototype].includes(Object.getPrototypeOf(value));
const shape = (value: unknown, keys: readonly string[]): value is RecordValue =>
  object(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const integer = (value: unknown, min = 0): value is number => finite(value) && Number.isSafeInteger(value) && value >= min;
const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const matches = (value: unknown, expected: readonly string[]) =>
  Array.isArray(value) && value.length === expected.length && expected.every((key, index) => value[index] === key);
const vector = (value: unknown, length: number): value is number[] =>
  Array.isArray(value) && value.length === length && Array.from(value).every(finite);
const digest = (value: unknown, length = 64) =>
  typeof value === 'string' && value.length === length && !/[^0-9a-f]/.test(value);

export interface Score { r2: number; mae: number; rmse: number }
interface Metrics { train: Score; test: Score; cvMean: Score; cvSampleStd: Score; folds: Score[] }
interface Parameters { domains: Record<string, [number, number]>; coefficients: number[]; intercept: number; metrics: Metrics }
interface ScenarioData { baseline: { constant: number; metrics: Metrics }; models: Record<Model, Parameters> }
export interface Artifact { scenarios: Record<Scenario, ScenarioData> }

const score = (value: unknown): value is Score & RecordValue =>
  shape(value, ['r2', 'mae', 'rmse']) && finite(value.r2) && finite(value.mae) && value.mae >= 0 && finite(value.rmse) && value.rmse >= 0;

function metrics(value: unknown, folds: number) {
  return shape(value, ['train', 'test', 'cvMean', 'cvSampleStd', 'folds'])
    && score(value.train) && score(value.test) && score(value.cvMean)
    && score(value.cvSampleStd) && value.cvSampleStd.r2 >= 0
    && Array.isArray(value.folds) && value.folds.length === folds && Array.from(value.folds).every(score);
}

function residuals(value: unknown) {
  return shape(value, ['mean', 'sampleStd', 'quantiles']) && finite(value.mean)
    && finite(value.sampleStd) && value.sampleStd >= 0 && vector(value.quantiles, 5)
    && value.quantiles.every((item, index, all) => index === 0 || item >= all[index - 1]);
}

function modelValid(value: unknown, id: Model, folds: number) {
  const expected = schema[id];
  const categorical = id === 'linear-multivariada';
  const keys = ['modelId', 'inputs', 'domains', 'transformedFeatures', 'transformation', 'coefficients', 'intercept', 'rank', 'metrics', 'testResiduals'];
  if (categorical) keys.push('categories', 'referenceCategory', 'unknownCategory');
  if (!shape(value, keys) || value.modelId !== id || value.transformation !== expected.transformation
    || !matches(value.transformedFeatures, expected.features) || !vector(value.coefficients, expected.features.length)
    || !finite(value.intercept) || !integer(value.rank) || value.rank > expected.features.length
    || !metrics(value.metrics, folds) || !residuals(value.testResiduals)
    || !shape(value.domains, expected.domains)
    || !Object.values(value.domains).every(range => vector(range, 2) && range[0] > 0 && range[0] <= range[1])) return false;
  const inputs = value.inputs;
  if (!Array.isArray(inputs) || inputs.length !== expected.fields.length || !expected.fields.every((field, index) => {
    const input: unknown = inputs[index];
    if (field === 'genero') return shape(input, ['field', 'type']) && input.field === field && input.type === 'string';
    const unit = field === 'idade' ? 'anos' : field === 'peso' ? 'kg' : 'cm';
    return shape(input, ['field', 'type', 'unit']) && input.field === field
      && input.type === (field === 'idade' ? 'integer' : 'number') && input.unit === unit;
  })) return false;
  const age = value.domains.idade;
  return !categorical || (matches(value.categories, ['F', 'M']) && value.referenceCategory === 'F' && value.unknownCategory === 'error'
    && vector(age, 2) && age.every(Number.isInteger));
}

function scenarioValid(value: unknown, id: Scenario, stream: number, folds: number, fraction: number) {
  if (!shape(value, ['scenarioId', 'datasetSha256', 'generatorStream', 'trainSize', 'testSize', 'foldSizes', 'models', 'baseline'])
    || value.scenarioId !== id || !digest(value.datasetSha256) || value.generatorStream !== stream
    || !integer(value.trainSize, folds * 2) || !integer(value.testSize, 2)
    || value.testSize !== Math.ceil((value.trainSize + value.testSize) * fraction)
    || !Array.isArray(value.foldSizes) || value.foldSizes.length !== folds || !shape(value.models, MODELS)) return false;
  const trainSize = value.trainSize;
  const parts = Array.from(value.foldSizes) as unknown[];
  if (!parts.every(fold => shape(fold, ['train', 'validation']) && integer(fold.train, 2)
    && integer(fold.validation, 2) && fold.train + fold.validation === trainSize)
    || parts.reduce<number>((sum, fold) => sum + (fold as { validation: number }).validation, 0) !== trainSize) return false;
  if (!MODELS.every(model => modelValid((value.models as RecordValue)[model], model, folds))) return false;
  const { models } = value as unknown as ScenarioData;
  if (!['peso', 'altura'].every(field => models['linear-imc'].domains[field].every((bound, i) => bound === models['linear-multivariada'].domains[field][i]))) return false;
  const baseline = value.baseline;
  return shape(baseline, ['modelId', 'strategy', 'constant', 'metrics', 'testResiduals'])
    && baseline.modelId === 'baseline-media' && baseline.strategy === 'mean' && finite(baseline.constant)
    && metrics(baseline.metrics, folds) && residuals(baseline.testResiduals);
}

export function validateArtifact(value: unknown): value is Artifact {
  if (!shape(value, ['schemaVersion', 'contractId', 'datasetSchemaVersion', 'generator', 'code', 'libraries', 'protocol', 'limitations', 'scenarios'])
    || value.schemaVersion !== 1 || value.datasetSchemaVersion !== 1 || value.contractId !== ML_CONTRACT || !text(value.limitations)
    || !shape(value.scenarios, SCENARIOS) || !shape(value.libraries, ['python', 'numpy', 'pandas', 'scikit-learn', 'scipy'])
    || !Object.values(value.libraries).every(text)) return false;
  const { generator, code, protocol, scenarios } = value;
  if (!shape(generator, ['version', 'algorithm', 'seed']) || generator.version !== '1.0.0' || generator.algorithm !== 'PCG64' || !integer(generator.seed)
    || !shape(code, ['baseRevision', 'state', 'hashFormat', 'sourceFiles']) || !digest(code.baseRevision, 40)
    || code.state !== 'reference-snapshot-v1' || code.hashFormat !== 'sha256-utf8-lf'
    || !shape(code.sourceFiles, ['__init__.py', 'cli.py', 'contract.py', 'data.py', 'export.py', 'generation.py', 'modeling.py', 'schema.py', 'serialization.py', 'training.py'])
    || !Object.values(code.sourceFiles).every(hash => digest(hash))) return false;
  if (!shape(protocol, ['testFraction', 'splitSeed', 'shuffle', 'crossValidation']) || !integer(protocol.splitSeed)
    || protocol.shuffle !== true || !finite(protocol.testFraction) || !(protocol.testFraction > 0 && protocol.testFraction < 1)
    || !shape(protocol.crossValidation, ['method', 'seed', 'folds', 'shuffle'])) return false;
  const { method, seed, folds, shuffle } = protocol.crossValidation;
  const fraction = protocol.testFraction;
  return method === 'KFold' && integer(seed) && integer(folds, 2) && shuffle === true
    && SCENARIOS.every((scenario, stream) => scenarioValid(scenarios[scenario], scenario, stream, folds, fraction));
}

export function bmi(weight: number, height: number) {
  const meters = height / 100;
  const denominator = meters * meters;
  if (height <= 0 || weight <= 0 || denominator === 0 || !Number.isFinite(denominator)) return NaN;
  return weight / denominator;
}

type ErrorCode = 'INVALID_ARTIFACT' | 'UNKNOWN_SCENARIO' | 'UNKNOWN_MODEL' | 'INVALID_INPUT'
  | 'MISSING_FIELD' | 'UNEXPECTED_FIELD' | 'INVALID_TYPE' | 'NON_FINITE' | 'UNKNOWN_CATEGORY' | 'OUT_OF_DOMAIN';

const failure = (code: ErrorCode, field: string | null = null) => ({ ok: false as const, error: { code, field } });
const choice = <T extends string>(options: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && options.some(option => option === value);

function codePointOrder(left: string, right: string) {
  const a = Array.from(left);
  const b = Array.from(right);
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const delta = a[i].codePointAt(0)! - b[i].codePointAt(0)!;
    if (delta) return delta;
  }
  return a.length - b.length;
}

export function predict(artifact: unknown, scenario: unknown, model: unknown, inputs: unknown) {
  if (!validateArtifact(artifact)) return failure('INVALID_ARTIFACT');
  if (!choice(SCENARIOS, scenario)) return failure('UNKNOWN_SCENARIO');
  if (!choice(MODELS, model)) return failure('UNKNOWN_MODEL');
  if (!object(inputs)) return failure('INVALID_INPUT');
  const fields: readonly string[] = schema[model].fields;
  for (const key of fields) if (!Object.hasOwn(inputs, key)) return failure('MISSING_FIELD', key);
  const extra = Object.keys(inputs).filter(key => !fields.includes(key)).sort(codePointOrder)[0];
  if (extra !== undefined) return failure('UNEXPECTED_FIELD', extra);
  const numbers: Record<string, number> = {};
  for (const key of fields) {
    const value = inputs[key];
    if (key === 'genero') {
      if (typeof value !== 'string') return failure('INVALID_TYPE', key);
    } else {
      if (typeof value !== 'number' || (key === 'idade' && finite(value) && !Number.isInteger(value))) return failure('INVALID_TYPE', key);
      numbers[key] = value;
    }
  }
  for (const [key, value] of Object.entries(numbers)) if (!finite(value)) return failure('NON_FINITE', key);
  if (model === 'linear-multivariada' && inputs.genero !== 'F' && inputs.genero !== 'M') return failure('UNKNOWN_CATEGORY', 'genero');
  const parameters = artifact.scenarios[scenario].models[model];
  for (const [key, value] of Object.entries(numbers)) {
    const [min, max] = parameters.domains[key];
    if (value < min || value > max) return failure('OUT_OF_DOMAIN', key);
  }
  if (model === 'linear-imc') {
    const value = bmi(numbers.peso, numbers.altura);
    if (!finite(value)) return failure('NON_FINITE', 'imc');
    const [min, max] = parameters.domains.imc;
    if (value < min || value > max) return failure('OUT_OF_DOMAIN', 'imc');
    numbers.imc = value;
  } else {
    numbers.genero_M = Number(inputs.genero === 'M');
  }
  let prediction = parameters.intercept;
  for (const [i, feature] of schema[model].features.entries()) prediction += parameters.coefficients[i] * numbers[feature];
  if (!finite(prediction)) return failure('NON_FINITE', 'prediction');
  return { ok: true as const, scenarioId: scenario, modelId: model, prediction };
}
