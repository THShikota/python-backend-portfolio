import { assert, createHash, readFileSync, test } from './node-builtins.mjs';
import { TasksApi, TASKS_CONTRACT } from '../../src/lib/playgrounds/tasks/api.ts';
import type { TaskState } from '../../src/lib/playgrounds/tasks/api.ts';
import { manifest } from './reference.ts';

type Body = { kind: 'json'; value: unknown } | { kind: 'text' | 'bytes'; value: string } | { kind: 'empty' };
interface Scenario {
  schemaVersion: number;
  contract: string;
  scenarioId: string;
  initialState: TaskState;
  steps: {
    request: { method: string; path: string; headers?: Record<string, string>; body: Body };
    expectedResponse: { status: number; headers: Record<string, string>; body: Body };
    expectedState: TaskState;
  }[];
}

const encoder = new TextEncoder();
const fixture = readFileSync(new URL('./reference/tasks_contract_vectors.json', import.meta.url));
const digest = '87303bc20bea36eb81e00d89f7082cb5fd26f081098cfdd7031d25e56ef843ad';
if (fixture.length !== 95_556 || createHash('sha256').update(fixture).digest('hex') !== digest) {
  throw new Error('Fixture CRUD diverge da referência fixada.');
}
const scenarios = JSON.parse(fixture.toString('utf8')) as Scenario[];

const toBytes = (body: Body) => {
  if (body.kind === 'bytes') return Uint8Array.from(body.value.match(/../g) ?? [], pair => Number.parseInt(pair, 16));
  if (body.kind === 'empty') return new Uint8Array();
  return encoder.encode(body.kind === 'json' ? JSON.stringify(body.value) : body.value);
};

test('Tasks fixture provenance and scenario counts', () => {
  assert.equal(manifest.tasks.sha256, digest);
  assert.equal(manifest.tasks.bytes, fixture.length);
  assert.equal(manifest.tasks.revision, '93ba03f65b3b4cd28b87aa2d1b1f516a38786200');
  assert.equal(manifest.tasks.contract, TASKS_CONTRACT);
  assert.equal(manifest.tasks.purpose, 'tests-only');
  assert.equal(scenarios.length, 8);
  assert.deepEqual(scenarios.map(s => s.steps.length), [11, 5, 8, 5, 6, 10, 4, 3]);
  assert.equal(scenarios.flatMap(s => s.steps).length, 52);
});

for (const scenario of scenarios) {
  test('Tasks contract: ' + scenario.scenarioId, () => {
    assert.equal(scenario.schemaVersion, 1);
    assert.equal(scenario.contract, TASKS_CONTRACT);
    const api = new TasksApi(scenario.initialState);
    for (const [index, { request, expectedResponse, expectedState }] of scenario.steps.entries()) {
      const label = 'passo ' + (index + 1);
      const headers = Object.fromEntries(Object.entries(request.headers ?? {}).map(([name, value]) => [name.toLowerCase(), value]));
      const actual = api.execute({ method: request.method, path: request.path, body: toBytes(request.body), media: headers['content-type'] });
      assert.equal(actual.status, expectedResponse.status, label);
      const actualHeaders = Object.fromEntries(Object.entries(actual.headers).map(([name, value]) => [name.toLowerCase(), value]));
      for (const [key, value] of Object.entries(expectedResponse.headers)) {
        const name = key.toLowerCase();
        if (name === 'allow') {
          const set = (input: string) => [...new Set(input.split(',').map(item => item.trim()))].sort();
          assert.deepEqual(set(actualHeaders[name] ?? ''), set(value), label);
        } else {
          assert.equal(actualHeaders[name], value, label);
        }
      }
      assert.deepEqual(actual.body, expectedResponse.body.kind === 'empty' ? undefined : 'value' in expectedResponse.body ? expectedResponse.body.value : undefined, label);
      assert.deepEqual(api.snapshot(), expectedState, label);
    }
  });
}

const post = (api: TasksApi, text: string, media = 'application/json') =>
  api.execute({ method: 'POST', path: '/tasks', media, body: encoder.encode(text) });

test('Tasks validates syntax before depth, and depth before overflow, including overwritten values', () => {
  const depth = (containers: number) => '['.repeat(containers) + '0' + ']'.repeat(containers);
  const api = new TasksApi();
  assert.equal(post(api, '{"title":' + depth(127) + ',"title":"Válida"}').status, 201);
  const deep = '{"title":1e999,"title":' + depth(128) + ',"title":"Válida"}';
  assert.deepEqual(post(api, deep).body, { message: 'O JSON excede a profundidade permitida', code: 'invalid_body' });
  assert.equal(post(api, deep.slice(0, -1)).status, 400);
  assert.deepEqual(post(api, '{"title":1e999,"title":"Válida"}').body, {
    message: 'O JSON contém um número fora do intervalo finito', code: 'invalid_number',
  });
  assert.equal(post(api, '{"title":"[1e999]"}', 'application/vendor+json; charset=utf-8').status, 201);
});

test('Tasks orders unknown fields by code point and rejects isolated surrogates and prototype keys', () => {
  const api = new TasksApi();
  assert.deepEqual(post(api, '{"\u{10000}":0,"\ue000":0}').body, {
    message: 'O corpo contém um campo desconhecido', code: 'unknown_field', field: '\ue000',
  });
  assert.deepEqual(post(api, '{"\\ud800":0}').body, {
    message: 'O corpo contém um campo desconhecido', code: 'unknown_field',
  });
  assert.deepEqual(post(api, '{"__proto__":{"polluted":true},"title":"válida"}').body, {
    message: 'O corpo contém um campo desconhecido', code: 'unknown_field', field: '__proto__',
  });
  assert.equal(Object.hasOwn(Object.prototype, 'polluted'), false);
  assert.equal(post(api, '{"title":"\\u001c"}').status, 201);
  assert.equal(post(api, '\ufeff{"title":"BOM"}').status, 400);
  assert.equal(post(api, '', 'text/plain').status, 415);
});

test('Tasks state and returned snapshots are isolated, while HEAD and invalid IDs respect precedence', () => {
  const api = new TasksApi();
  const other = new TasksApi();
  assert.equal(post(api, '{"title":"Tarefa"}').status, 201);
  api.snapshot().tasks[0].title = 'Mudança externa';
  assert.equal(api.snapshot().tasks[0].title, 'Tarefa');
  assert.deepEqual(other.snapshot(), { tasks: [], nextId: 1 });
  const body = new Uint8Array();
  assert.equal(api.execute({ method: 'HEAD', path: '/tasks/0001', body }).body, undefined);
  assert.equal(api.execute({ method: 'HEAD', path: '/tasks/2', body }).status, 404);
  assert.equal(api.execute({ method: 'PATCH', path: '/tasks/9007199254740992', body }).status, 404);
  assert.equal(api.execute({ method: 'GET', path: '/tasks/1%0A', body }).status, 404);
  assert.equal(api.execute({ method: 'PATCH', path: '/tasks/9007199254740991', body }).status, 405);
  assert.equal(api.execute({ method: 'PUT', path: '/tasks/999', body, declaredBytes: 16_385 }).status, 404);
});
