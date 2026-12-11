import { assert, test } from './node-builtins.mjs';
import { MAX_BODY_BYTES, JSON_MEDIA } from '../../src/lib/playgrounds/calculator/contract.ts';
import type { CalculatorOperation, CalculatorRequest } from '../../src/lib/playgrounds/calculator/contract.ts';
import { dispatchCalculator } from '../../src/lib/playgrounds/calculator/dispatch.ts';
import { roundNumPy, roundPython } from '../../src/lib/playgrounds/calculator/numeric.ts';
import { MAX_JSON_DEPTH } from '../../src/lib/playgrounds/calculator/validation.ts';
import { readVerifiedFixture } from './reference.ts';

const encode = (text: string) => new TextEncoder().encode(text);
const request = (operation: CalculatorOperation, text: string, media = JSON_MEDIA as string) => (
  dispatchCalculator({ operation, media, body: encode(text) })
);
const fixture = readVerifiedFixture();

for (const vector of fixture.vectors) {
  test(`referência ${vector.id}`, () => {
    if ('kind' in vector) {
      assert.deepEqual(vector.input.map(roundPython), vector.response.C1);
      assert.deepEqual(vector.input.map(roundNumPy), vector.response.C2);
      return;
    }
    const actual = request(vector.operation, vector.raw_body ?? JSON.stringify(vector.input));
    assert.equal(actual.status, vector.status);
    assert.deepEqual(actual.headers, { 'Content-Type': JSON_MEDIA });
    if (vector.response) {
      assert.equal(actual.status, 200);
      if (actual.status !== 200) throw new Error('Expected successful response');
      const expected = vector.response.data;
      if (actual.body.data.Calculator === 3 && expected.value !== undefined) {
        const { value, ...metadata } = actual.body.data;
        const { value: expectedValue, ...expectedMetadata } = expected;
        const tolerance = fixture.comparison['C3.value'];
        assert.ok(Number.isFinite(value));
        assert.ok(Math.abs(value - expectedValue) <= Math.max(tolerance.absolute, tolerance.relative * Math.abs(expectedValue)));
        assert.deepEqual({ ...actual.body, data: metadata }, { data: expectedMetadata });
      } else {
        assert.deepEqual(actual.body, vector.response);
      }
    } else {
      if (actual.status === 200) throw new Error('Expected failure response');
      const [error] = actual.body.errors;
      assert.deepEqual(Object.keys(actual.body), ['errors']);
      assert.equal(actual.body.errors.length, 1);
      assert.equal(error.code, vector.code);
      assert.equal(error.field, vector.field);
      assert.deepEqual(Object.keys(error).sort(), vector.field ? ['code', 'detail', 'field', 'title'] : ['code', 'detail', 'title']);
      assert.ok(typeof error.title === 'string' && error.title);
      assert.ok(typeof error.detail === 'string' && error.detail);
    }
  });
}

test('byte limit is inclusive, counts UTF-8 and precedes empty body and media', () => {
  const opening = '{"number":1,"extra":"';
  const closing = '"}';
  const available = MAX_BODY_BYTES - opening.length - closing.length;
  const text = opening + 'é'.repeat(Math.floor(available / 2)) + ' '.repeat(available % 2) + closing;
  assert.equal(encode(text).length, MAX_BODY_BYTES);
  assert.equal(request(1, text).status, 200);
  const error = { errors: [{ title: 'PayloadTooLarge', detail: 'O corpo deve ter no máximo 16384 bytes.', code: 'payload_too_large' }] };
  assert.deepEqual(request(1, text + ' ', 'text/plain').body, error);
  const response = dispatchCalculator({ operation: 1, body: encode(''), declaredBodyBytes: MAX_BODY_BYTES + 1 });
  assert.equal(response.status, 413);
  assert.deepEqual(response.body, error);
});

test('empty body precedes media, which precedes UTF-8 and JSON', () => {
  const syntax = { errors: [{ title: 'BadRequest', detail: 'Envie um corpo JSON válido.', code: 'invalid_json' }] };
  assert.deepEqual(dispatchCalculator({ operation: 1, body: encode('') }).body, syntax);
  assert.deepEqual(dispatchCalculator({ operation: 1, body: Uint8Array.of(255) }).body, {
    errors: [{ title: 'UnsupportedMediaType', detail: 'Use application/json ou application/*+json.', code: 'unsupported_media_type' }],
  });
  assert.deepEqual(dispatchCalculator({ operation: 1, body: Uint8Array.of(255), media: JSON_MEDIA }).body, syntax);
  for (const body of ['\uFEFF{"number":1}', ' ', '{"number":', '{"extra":NaN,"number":1}', '{"extra":Infinity,"number":1}', '{"extra":-Infinity,"number":1}']) {
    assert.deepEqual(request(1, body).body, syntax);
  }
  for (const media of ['APPLICATION/JSON; charset=latin1', 'application/vnd.demo+json; charset=UTF-8']) {
    assert.equal(request(1, '{"number":1}', media).status, 200);
  }
  assert.equal(request(1, '{}', 'text/example+json').status, 415);
});

test('duplicate keys, escaped names and extras have Python semantics without prototype mutation', () => {
  const payload = '{"number":false,"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"prototype":1,"n\\u0075mber":1,"extra":1e309}';
  assert.deepEqual(request(1, payload).body, { data: { Calculator: 1, result: 14.25 } });
  assert.equal(Object.hasOwn(Object.prototype, 'polluted'), false);
  assert.deepEqual(request(1, '{"__proto__":{"number":1}}').body, {
    errors: [{ title: 'UnprocessableEntity', detail: 'body mal formatado!', code: 'missing_field', field: '/number' }],
  });
});

test('depth policy counts nested values, skips quoted delimiters and follows syntax', () => {
  const nested = (count: number) => '{"number":1,"extra":' + '['.repeat(count) + '0' + ']'.repeat(count) + '}';
  assert.equal(request(1, nested(MAX_JSON_DEPTH - 1)).status, 200);
  assert.deepEqual(request(1, nested(MAX_JSON_DEPTH)).body, {
    errors: [{ title: 'UnprocessableEntity', detail: 'O corpo excede o limite de profundidade do parser JSON.', code: 'invalid_body' }],
  });
  assert.equal(request(1, nested(MAX_JSON_DEPTH).slice(0, -1)).status, 400);
  assert.equal(request(1, JSON.stringify({ number: 1, extra: '\\"' + '['.repeat(MAX_JSON_DEPTH + 1) })).status, 200);
});

test('validations preserve root, field, type, length and item precedence', () => {
  for (const body of ['[]', 'null', 'true', '7', '"{}"']) {
    assert.deepEqual(request(1, body).body, {
      errors: [{ title: 'UnprocessableEntity', detail: 'O corpo deve ser um objeto JSON.', code: 'invalid_body' }],
    });
  }
  for (const value of ['"1"', 'null', '{}', '[]', 'false']) {
    assert.deepEqual(request(1, `{"number":${value}}`).body, {
      errors: [{ title: 'UnprocessableEntity', detail: 'Informe um número JSON.', code: 'invalid_type', field: '/number' }],
    });
  }
  assert.deepEqual(request(2, '{"numbers":{}}').body, {
    errors: [{ title: 'UnprocessableEntity', detail: 'Informe uma lista de números JSON.', code: 'invalid_type', field: '/numbers' }],
  });
  assert.deepEqual(request(2, '{"numbers":[false]}').body, {
    errors: [{ title: 'UnprocessableEntity', detail: 'A lista deve ter entre 2 e 256 itens.', code: 'invalid_length', field: '/numbers' }],
  });
  assert.deepEqual(request(3, '{"numbers":[0,1e309,false]}').body, {
    errors: [{ title: 'UnprocessableEntity', detail: 'A entrada ou o cálculo excede a faixa numérica permitida.', code: 'numeric_range', field: '/numbers/1' }],
  });
});

test('strict magnitude boundaries, signed zero, subnormals and list limits', () => {
  for (const token of ['1000000000000', '999999999999.9999', '5e-324', '-0', '-1e-400']) {
    assert.equal(request(1, `{"number":${token}}`).status, 200);
  }
  for (const token of ['1000000000000.0001', '-1000000000000.0001', '-5e-324']) {
    assert.equal(request(1, `{"number":${token}}`).status, 422);
  }
  assert.equal(request(2, '{"numbers":[-1000000000000,1000000000000]}').status, 200);
  assert.equal(request(2, '{"numbers":[-1000000000000.0001,1]}').status, 422);
  assert.equal(request(3, '{"numbers":[-1000000000000]}').status, 200);
  const list = Array<number>(256).fill(0);
  list[255] = 1;
  for (const operation of [2, 3] as const) {
    assert.equal(request(operation, JSON.stringify({ numbers: list })).status, 200);
    assert.equal(request(operation, JSON.stringify({ numbers: [...list, 0] })).status, 422);
  }
});

test('complex phase, repeated transformations and underflow follow Calculator 2', () => {
  assert.deepEqual(request(2, '{"numbers":[-2,-4,-8]}').body, { data: { Calculator: 2, result: 0.05 } });
  for (const list of ['[-1,-1,-1]', '[-0,0]', '[5e-324,-5e-324]', '[1e-200,2e-200]', '[1000000000000,1000000000000]']) {
    assert.deepEqual(request(2, `{"numbers":${list}}`).body, {
      errors: [{ title: 'UnprocessableEntity', detail: 'O desvio padrão deve ser maior que zero.', code: 'zero_standard_deviation', field: '/numbers' }],
    });
  }
  const tiny = request(2, '{"numbers":[0,1e-160]}');
  assert.equal(tiny.status, 200);
  if (tiny.status === 200 && tiny.body.data.Calculator === 2) assert.ok(tiny.body.data.result > 1e150);
});

test('product checks overflow at each multiplication and accepts finite underflow and equality', () => {
  assert.deepEqual(request(3, '{"numbers":[2,3]}').body, {
    errors: [{ title: 'BadRequest', detail: 'Falha no processo: Variancia menor que Multiplicação', code: 'variance_below_product' }],
  });
  assert.deepEqual(request(3, '{"numbers":[0]}').body, { data: { Calculator: 3, value: 0, Success: true } });
  const large = Array<number>(26).fill(1e12);
  assert.equal(request(3, JSON.stringify({ numbers: [...large, 0] })).status, 422);
  assert.equal(request(3, JSON.stringify({ numbers: [0, ...large] })).status, 200);
  assert.equal(request(3, '{"numbers":[1e-200,1e-200]}').status, 200);
});

test('rounding distinguishes adjacent binary values, sign and high magnitudes', () => {
  const values = [0.12499999999999999, 0.125, 0.12500000000000003, 0.375, -0.375, -2.675, 2 ** 49, Number.MIN_VALUE, -Number.MIN_VALUE, -0];
  assert.deepEqual(values.map(roundPython), [0.12, 0.12, 0.13, 0.38, -0.38, -2.67, 2 ** 49, 0, -0, -0]);
  assert.deepEqual(values.map(roundNumPy), [0.12, 0.12, 0.13, 0.38, -0.38, -2.68, 2 ** 49, 0, -0, -0]);
  assert.equal(roundPython(0.005), 0.01);
  assert.equal(roundNumPy(0.005), 0);
});

test('unexpected failures produce a generic envelope and calls are independent', () => {
  const unexpected: CalculatorRequest = {
    operation: 1,
    get body(): Uint8Array { throw new Error('private details'); },
  };
  assert.deepEqual(dispatchCalculator(unexpected), {
    status: 500,
    headers: { 'Content-Type': JSON_MEDIA },
    body: { errors: [{ title: 'Server Error', detail: 'Não foi possível concluir o cálculo.', code: 'internal_error' }] },
  });
  assert.equal(request(1, '{}').status, 422);
  assert.deepEqual(request(1, '{"number":0}').body, { data: { Calculator: 1, result: 13.59 } });
});
