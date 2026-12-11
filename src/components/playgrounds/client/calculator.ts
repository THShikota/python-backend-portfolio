import { JSON_MEDIA, MAX_BODY_BYTES } from '../../../lib/playgrounds/calculator/contract.ts';
import type { CalculatorOperation } from '../../../lib/playgrounds/calculator/contract.ts';
import { dispatchCalculator } from '../../../lib/playgrounds/calculator/dispatch.ts';
import { calculatorLanguage } from '../calculator-copy.ts';
import { fieldError } from './field-error';

const encoder = new TextEncoder();

function utf8Length(text: string) {
  let bytes = 0;
  for (const character of text) {
    const code = character.codePointAt(0)!;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

function initialize(root: HTMLElement) {
  const en = document.documentElement.lang === 'en';
  const { copy, operations, statusLabels, transportExamples } = calculatorLanguage(en);
  const displayNumber = new Intl.NumberFormat(en ? 'en' : 'pt-BR');
  function find<T extends HTMLElement>(selector: string, type: { new(): T }): T {
    const node = root.querySelector(selector);
    if (!(node instanceof type)) throw new Error('Incomplete calculator markup');
    return node;
  }

  const fallback = find('[data-fallback]', HTMLElement);
  const form = find('[data-form]', HTMLFormElement);
  const operationField = find('[data-operation]', HTMLSelectElement);
  const exampleField = find('[data-example]', HTMLSelectElement);
  const media = find('[data-media]', HTMLInputElement);
  const body = find('[data-body]', HTMLTextAreaElement);
  const purpose = find('[data-purpose]', HTMLElement);
  const endpoint = find('[data-endpoint]', HTMLElement);
  const byteCount = find('[data-byte-count]', HTMLElement);
  const idle = find('[data-idle]', HTMLElement);
  const exchange = find('[data-exchange]', HTMLElement);
  const status = find('[data-result-status]', HTMLElement);
  const headers = find('[data-headers]', HTMLElement);
  const output = find('[data-output]', HTMLElement);
  const copyButton = find('[data-copy]', HTMLButtonElement);
  const reset = find('[data-reset]', HTMLButtonElement);
  const feedback = find('[data-feedback]', HTMLElement);
  const error = fieldError(find('#calculator-field-error', HTMLElement));

  let operation: CalculatorOperation = 1;
  let examples = [...operations[operation].examples, ...transportExamples];
  let byteLength = 0;
  let revision = 0;

  function updateByteCount() {
    byteLength = utf8Length(body.value);
    const count = displayNumber.format(byteLength);
    byteCount.textContent = `${count} bytes${byteLength > MAX_BODY_BYTES ? ` · ${copy.tooLarge}` : ''}`;
  }

  function clearResult(message: string) {
    revision++;
    idle.textContent = message;
    idle.hidden = false;
    exchange.hidden = true;
    status.textContent = headers.textContent = output.textContent = feedback.textContent = '';
    error.clear();
  }

  function fillExample(index: number, message: string) {
    const example = examples[index];
    if (!example) return;
    media.value = example.media ?? JSON_MEDIA;
    body.value = example.body;
    updateByteCount();
    clearResult(message);
  }

  function selectOperation(value: CalculatorOperation, message: string) {
    operation = value;
    purpose.textContent = operations[value].description;
    endpoint.textContent = `/calculator/${value}`;
    const operationExamples = operations[value].examples;
    examples = [...operationExamples, ...transportExamples];
    const custom = new Option(en ? 'Custom request' : 'Requisição personalizada', 'custom');
    custom.disabled = true;
    const groups = [
      { label: en ? 'Operation examples' : 'Casos da operação', start: 0, end: operationExamples.length },
      { label: en ? 'Transport examples' : 'Casos de transporte', start: operationExamples.length, end: examples.length },
    ];
    exampleField.replaceChildren(custom, ...groups.map(({ label, start, end }) => {
      const group = document.createElement('optgroup');
      group.label = label;
      for (let index = start; index < end; index++) group.append(new Option(examples[index].label, String(index)));
      return group;
    }));
    exampleField.value = '0';
    fillExample(0, message);
  }

  operationField.addEventListener('change', () => {
    const value = Number(operationField.value);
    if (value === 1 || value === 2 || value === 3) selectOperation(value, copy.edited);
  });
  exampleField.addEventListener('change', () => fillExample(Number(exampleField.value), copy.edited));
  form.addEventListener('input', ({ target }) => {
    if (target !== body && target !== media) return;
    if (target === body) updateByteCount();
    exampleField.value = 'custom';
    clearResult(copy.edited);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearResult(copy.idle);
    updateByteCount();
    // An oversized request is rejected before the motor reads any bytes.
    const bytes = byteLength <= MAX_BODY_BYTES ? encoder.encode(body.value) : new Uint8Array(MAX_BODY_BYTES + 1);
    const result = dispatchCalculator({ operation, media: media.value, body: bytes });
    const label = `${result.status} · ${statusLabels[result.status]}`;
    status.textContent = label;
    status.toggleAttribute('data-error', result.status !== 200);
    headers.textContent = `Content-Type: ${result.headers['Content-Type']}`;
    output.textContent = JSON.stringify(result.body, null, 2);
    idle.hidden = true;
    exchange.hidden = false;
    const summary = `${copy.statusPrefix}: ${label}.`;
    if (result.status !== 200 && result.status !== 500) {
      const issue = result.body.errors[0];
      const control = result.status === 415 ? media : body;
      const field = issue.field ? ` (${issue.field})` : '';
      const english = result.status === 415 ? 'Use application/json or application/*+json.'
        : result.status === 413 ? 'Reduce the JSON body to at most 16 KiB.'
          : issue.code === 'invalid_json' ? 'Enter a valid JSON body.'
            : issue.code === 'variance_below_product' ? 'The variance is lower than the product.'
              : issue.code === 'zero_standard_deviation' ? 'The transformed values have zero standard deviation.'
                : 'Check the JSON fields, number limits, and format for this operation.';
      const detail = (en ? english : issue.detail) + field;
      const alreadyFocused = document.activeElement === control;
      error.show(control, `${summary} ${detail}`);
      if (alreadyFocused) feedback.textContent = `${summary} ${detail}`;
    } else feedback.textContent = summary;
  });
  reset.addEventListener('click', () => {
    operationField.value = '1';
    selectOperation(1, copy.idle);
    feedback.textContent = copy.reset;
  });
  copyButton.addEventListener('click', async () => {
    const json = output.textContent;
    if (!json || exchange.hidden) return;
    const copiedRevision = revision;
    try {
      await navigator.clipboard.writeText(json);
      if (revision === copiedRevision) feedback.textContent = copy.copied;
    } catch {
      if (revision !== copiedRevision) return;
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      feedback.textContent = copy.copyFailed;
    }
  });

  selectOperation(1, copy.idle);
  form.hidden = false;
  fallback.hidden = true;
}

export function initializeCalculatorPlaygrounds() {
  for (const root of document.querySelectorAll<HTMLElement>('[data-calculator-playground]')) {
    if (root.dataset.ready === 'true') continue;
    try {
      initialize(root);
      root.dataset.ready = 'true';
    } catch {
      // The static fallback remains visible until initialization succeeds.
    }
  }
}
