import { createHash, readFileSync } from './node-builtins.mjs';
import { CALCULATOR_CONTRACT } from '../../src/lib/playgrounds/calculator/contract.ts';
import type { CalculatorOperation } from '../../src/lib/playgrounds/calculator/contract.ts';

type HttpVector = {
  id: string;
  operation: CalculatorOperation;
  input?: object;
  raw_body?: string;
  status: number;
  response?: { data: { Calculator: number; result?: number; value?: number; Success?: true } };
  code?: string;
  field?: string;
};

type RoundingVector = {
  id: 'V24';
  kind: 'rounding';
  input: number[];
  response: { C1: number[]; C2: number[] };
};

type Fixture = {
  contract: string;
  comparison: { default: string; 'C3.value': { absolute: number; relative: number } };
  vectors: (HttpVector | RoundingVector)[];
};

export const byteCount = 3402;
export const sha256 = 'c67c2e77d9bbc84cc9eaf6b78e6f70eca6fbe296ee118db5b75e439fdafb8b14';
export const manifest = JSON.parse(readFileSync(new URL('./reference/manifest.json', import.meta.url), 'utf8'));

export function readVerifiedFixture(): Fixture {
  const bytes = readFileSync(new URL('./reference/calculator_contract_vectors.json', import.meta.url));
  if (bytes.length !== byteCount || createHash('sha256').update(bytes).digest('hex') !== sha256) {
    throw new Error('Calculator fixture bytes differ from the pinned reference.');
  }
  const fixture = JSON.parse(bytes.toString('utf8')) as Fixture;
  if (fixture.contract !== CALCULATOR_CONTRACT) throw new Error('Unexpected calculator contract.');
  return fixture;
}
