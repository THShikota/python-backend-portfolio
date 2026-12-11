import { assert, test } from './node-builtins.mjs';
import { fieldError } from '../../src/components/playgrounds/client/field-error.ts';

function element(id: string, description?: string) {
  const attrs = new Map<string, string>();
  if (description) attrs.set('aria-describedby', description);
  const node = {
    id, hidden: true, textContent: '',
    getAttribute: (key: string) => attrs.get(key) ?? null,
    setAttribute: (key: string, value: string) => { attrs.set(key, value); },
    removeAttribute: (key: string) => { attrs.delete(key); },
    focus: () => {},
  };
  return { node, element: node as unknown as HTMLElement };
}

test('field errors describe the control before focusing it and restore original hints', () => {
  const message = element('error');
  const input = element('json', 'hint byte-count');
  let focused = 0;
  input.node.focus = () => {
    focused++;
    assert.equal(message.node.hidden, false);
    assert.equal(message.node.textContent, 'Enter valid JSON.');
    assert.equal(input.node.getAttribute('aria-invalid'), 'true');
    assert.equal(input.node.getAttribute('aria-describedby'), 'hint byte-count error');
  };
  const error = fieldError(message.element);
  error.show(input.element, 'Enter valid JSON.');
  assert.equal(focused, 1);
  error.clear();
  assert.equal(input.node.getAttribute('aria-describedby'), 'hint byte-count');
  assert.equal(input.node.getAttribute('aria-invalid'), null);
  assert.equal(message.node.hidden, true);
});

test('editing can report an error without moving focus or retaining stale field descriptions', () => {
  const message = element('error');
  const first = element('first');
  const second = element('second', 'range');
  first.node.focus = second.node.focus = () => assert.fail('Unexpected focus change');
  const error = fieldError(message.element);
  error.show(first.element, 'First error.', false);
  error.show(second.element, 'Second error.', false);
  assert.equal(first.node.getAttribute('aria-describedby'), null);
  assert.equal(first.node.getAttribute('aria-invalid'), null);
  assert.equal(second.node.getAttribute('aria-describedby'), 'range error');
  assert.equal(message.node.textContent, 'Second error.');
  error.clear();
  assert.equal(second.node.getAttribute('aria-describedby'), 'range');
});
