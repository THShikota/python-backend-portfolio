import { assert, test } from './node-builtins.mjs';
import { CALCULATOR_CONTRACT } from '../../src/lib/playgrounds/calculator/contract.ts';
import { byteCount, manifest, readVerifiedFixture, sha256 } from './reference.ts';

test('fixture bytes, manifest and case counts identify the pinned upstream contract', () => {
  const fixture = readVerifiedFixture();
  const cases = fixture.vectors;
  assert.deepEqual(cases.map(({ id }) => id), Array.from({ length: 24 }, (_, index) => `V${String(index + 1).padStart(2, '0')}`));
  const http = cases.filter((vector) => 'status' in vector);
  assert.equal(http.length, 23);
  assert.equal(cases.length - http.length, 1);
  assert.deepEqual(fixture.comparison, { default: 'exact', 'C3.value': { absolute: 1e-12, relative: 1e-12 } });
  assert.equal(Object.hasOwn(fixture, 'schemaVersion'), false);
  assert.equal(manifest.sha256, sha256);
  assert.equal(manifest.bytes, byteCount);
  assert.equal(manifest.contract, CALCULATOR_CONTRACT);
  assert.equal(manifest.httpCases, 23);
  assert.equal(manifest.roundingCases, 1);
  assert.equal(manifest.purpose, 'tests-only');
  assert.equal(manifest.revision, 'fb547ab64faa8ec70b0362104b6bea417d5a5bbf');
  assert.equal(manifest.sourceUrl, `${manifest.repository}/blob/${manifest.revision}/${manifest.sourcePath}`);
  assert.equal(manifest.localPath, 'tests/playgrounds/reference/calculator_contract_vectors.json');
});
