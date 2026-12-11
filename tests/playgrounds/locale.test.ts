import { assert, test } from './node-builtins.mjs';
import { alternateHref, homeHref, isEnglish, localizeContent, translator } from '../../src/lib/locale.ts';
import { calculatorLanguage } from '../../src/components/playgrounds/calculator-copy.ts';

const routes = ['/', '/projetos/flask-calculator/', '/projetos/tasks-flask-crud/', '/projetos/scikit-learn-model/', '/projetos/duelo-python/'];
test('localized site routes are paired without changing project paths', () => {
  for (const route of routes) {
    const target = alternateHref(route);
    assert.equal(isEnglish(route), false);
    assert.equal(isEnglish(target), true);
    assert.equal(homeHref(target), '/en/');
    assert.equal(alternateHref(target), route);
  }
  assert.equal(isEnglish('/enigma/'), false);
});

test('localization preserves data keys and calculator examples', () => {
  const subject = { id: 'projetos', label: 'Projetos' };
  assert.deepEqual(localizeContent(subject, '/en/'), { id: 'projetos', label: 'Projects' });
  assert.deepEqual(localizeContent(subject, '/'), subject);
  assert.equal(translator('/en/')('OUT_OF_DOMAIN'), 'OUT_OF_DOMAIN');
  const en = calculatorLanguage(true);
  const pt = calculatorLanguage(false);
  for (const id of [1, 2, 3] as const) {
    assert.ok(en.operations[id].examples.every(example => example.label));
    assert.deepEqual(en.operations[id].examples.map(({ body }) => body), pt.operations[id].examples.map(({ body }) => body));
  }
});
