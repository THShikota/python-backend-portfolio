import { bmi, SCENARIOS, type Scenario } from './contract.ts';

export const CLASSIFICATION_CONTRACT = 'scikit-learn-model-5.4.C-classification';
export const SYNTHETIC_NOTICE = 'Experimento educacional com dados inteiramente sintéticos. Não representa diagnóstico, avaliação de risco ou recomendação médica.';
export const CLASS_MODELS = ['dummy-prior', 'logistic-regression'] as const;
export const CLASS_FIELDS = ['idade', 'peso', 'altura', 'genero'] as const;
export const DOMAINS = { idade: [21, 79], peso: [48, 124], altura: [145, 201] } as const;
export const DEFAULT_THRESHOLD = 0.5;
export const CLASS_LABELS = ['Classe negativa simulada', 'Classe positiva simulada'] as const;

const numeric = ['idade', 'peso', 'altura'] as const;
const featureOrder = [...numeric, 'imc', 'genero_M'];
const inputsSchema = [
  { field: 'idade', type: 'integer', unit: 'anos', range: DOMAINS.idade },
  { field: 'peso', type: 'number', unit: 'kg', range: DOMAINS.peso },
  { field: 'altura', type: 'number', unit: 'cm', range: DOMAINS.altura },
  { field: 'genero', type: 'string', categories: ['F', 'M'] },
];
export type ClassModel = typeof CLASS_MODELS[number];
interface LogisticParameters {
  coefficients: number[];
  means: number[];
  scales: number[];
  intercept: number;
}
interface ClassScenario {
  models: { 'dummy-prior': { probability: number }; 'logistic-regression': LogisticParameters };
}
export interface ClassificationArtifact { scenarios: Record<Scenario, ClassScenario> }

export const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && [null, Object.prototype].includes(Object.getPrototypeOf(value));
export const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const probability = (value: unknown): value is number => finite(value) && value >= 0 && value <= 1;
export const exactKeys = (value: unknown, keys: readonly string[]): value is Record<string, unknown> =>
  record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

function equal(value: unknown, want: unknown): boolean {
  if (Array.isArray(want)) return Array.isArray(value) && value.length === want.length && want.every((v, i) => equal(value[i], v));
  if (record(want)) return exactKeys(value, Object.keys(want)) && Object.entries(want).every(([k, v]) => equal(value[k], v));
  return value === want;
}

export function validateClassification(value: unknown): value is ClassificationArtifact {
  if (!record(value) || value.contractId !== CLASSIFICATION_CONTRACT || value.schemaVersion !== 1
    || !equal(value.inputs, inputsSchema) || !equal(value.classOrder, [0, 1]) || !equal(value.classLabels, CLASS_LABELS)
    || value.notice !== SYNTHETIC_NOTICE || value.defaultThreshold !== DEFAULT_THRESHOLD
    || value.thresholdRule !== 'probability >= threshold' || !record(value.provenance)
    || !exactKeys(value.scenarios, SCENARIOS)) return false;
  const { scenarios } = value;
  const vector = (entries: unknown, length: number): entries is number[] =>
    Array.isArray(entries) && entries.length === length && Array.from(entries).every(finite);
  return SCENARIOS.every(id => {
    const entry = scenarios[id];
    if (!record(entry) || entry.scenarioId !== id || typeof entry.datasetSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(entry.datasetSha256)
      || !exactKeys(entry.models, CLASS_MODELS)) return false;
    const baseline = entry.models['dummy-prior'];
    const logistic = entry.models['logistic-regression'];
    return record(baseline) && probability(baseline.probability) && record(logistic)
      && equal(logistic.featureOrder, featureOrder) && logistic.referenceCategory === 'F'
      && logistic.transform === 'bmi-binary64-standard-scaler-drop-first-v1'
      && vector(logistic.means, 4) && vector(logistic.scales, 4) && logistic.scales.every(scale => scale > 0)
      && vector(logistic.coefficients, 5) && finite(logistic.intercept);
  });
}

export function sigmoid(logit: number) {
  if (logit >= 0) return 1 / (1 + Math.exp(-logit));
  const exponential = Math.exp(logit);
  return exponential / (1 + exponential);
}

export const classAt = (score: number, threshold: number) => score >= threshold ? 1 : 0;

type ErrorCode = 'INVALID_ARTIFACT' | 'UNKNOWN_SCENARIO' | 'UNKNOWN_MODEL' | 'INVALID_INPUT' | 'MISSING_FIELD'
  | 'UNEXPECTED_FIELD' | 'INVALID_TYPE' | 'NON_FINITE' | 'UNKNOWN_CATEGORY' | 'OUT_OF_DOMAIN';
const failure = (code: ErrorCode, field: string | null = null) => ({ ok: false as const, error: { code, field } });

function unicodeOrder(a: string, b: string) {
  const left = Array.from(a);
  const right = Array.from(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const delta = left[i].codePointAt(0)! - right[i].codePointAt(0)!;
    if (delta) return delta;
  }
  return left.length - right.length;
}

export function classify(artifact: unknown, scenario: unknown, model: unknown, inputs: unknown, threshold: unknown = DEFAULT_THRESHOLD) {
  if (!validateClassification(artifact)) return failure('INVALID_ARTIFACT');
  const scenarioId = SCENARIOS.find(id => id === scenario);
  if (!scenarioId) return failure('UNKNOWN_SCENARIO');
  const modelId = CLASS_MODELS.find(id => id === model);
  if (!modelId) return failure('UNKNOWN_MODEL');
  if (!record(inputs) || Object.getOwnPropertySymbols(inputs).length) return failure('INVALID_INPUT');
  for (const field of CLASS_FIELDS) if (!Object.hasOwn(inputs, field)) return failure('MISSING_FIELD', field);
  const extra = Object.keys(inputs).filter(key => !CLASS_FIELDS.some(field => field === key)).sort(unicodeOrder)[0];
  if (extra !== undefined) return failure('UNEXPECTED_FIELD', extra);
  const { idade, peso, altura, genero } = inputs;
  if (typeof idade !== 'number') return failure('INVALID_TYPE', 'idade');
  if (typeof peso !== 'number') return failure('INVALID_TYPE', 'peso');
  if (typeof altura !== 'number') return failure('INVALID_TYPE', 'altura');
  if (typeof genero !== 'string') return failure('INVALID_TYPE', 'genero');
  if (typeof threshold !== 'number') return failure('INVALID_TYPE', 'threshold');
  const numbers = { idade, peso, altura, threshold };
  for (const [field, value] of Object.entries(numbers)) if (!finite(value)) return failure('NON_FINITE', field);
  if (!Number.isInteger(idade)) return failure('INVALID_TYPE', 'idade');
  if (genero !== 'F' && genero !== 'M') return failure('UNKNOWN_CATEGORY', 'genero');
  for (const field of numeric) {
    const [min, max] = DOMAINS[field];
    if (numbers[field] < min || numbers[field] > max) return failure('OUT_OF_DOMAIN', field);
  }
  if (!probability(threshold)) return failure('OUT_OF_DOMAIN', 'threshold');
  const models = artifact.scenarios[scenarioId].models;
  let score = models['dummy-prior'].probability;
  if (modelId === 'logistic-regression') {
    const model = models[modelId];
    const features = [idade, peso, altura, bmi(peso, altura)]
      .map((value, i) => (value - model.means[i]) / model.scales[i]);
    features.push(Number(genero === 'M'));
    let logit = 0;
    for (const [i, coefficient] of model.coefficients.entries()) logit += coefficient * features[i];
    logit += model.intercept;
    if (!finite(logit)) return failure('NON_FINITE', 'prediction');
    score = sigmoid(logit);
  }
  const classId = classAt(score, threshold);
  return { ok: true as const, scenarioId, modelId, probability: score, threshold, classId, label: CLASS_LABELS[classId] };
}
