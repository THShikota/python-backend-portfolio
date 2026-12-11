import artifact from '../../../lib/playgrounds/ml/classification.json';
import { CLASS_FIELDS, DEFAULT_THRESHOLD, classify, probability, validateClassification } from '../../../lib/playgrounds/ml/classification';
import { label, labText } from '../ml-copy';
import { decisionCopy } from './ml-result';
import { fieldError } from './field-error';

const presets = {
  reference: [48, 78.5, 173.5, 'M'],
  lower: [21, 48, 201, 'F'],
  upper: [79, 124, 145, 'M'],
} as const;

export function initializeClassification(form: HTMLFormElement, en: boolean, updateCharts: () => void) {
  const l = labText(en);
  const feedback = form.querySelector<HTMLElement>('[data-class-feedback]');
  const indicator = form.querySelector<HTMLElement>('[data-class-indicator]');
  const bar = indicator?.querySelector<HTMLElement>('.ml-probability');
  const scale = indicator?.querySelector<HTMLElement>('[data-class-scale]');
  const fieldMessage = form.querySelector<HTMLElement>('#ml-class-field-error');
  if (!feedback || !indicator || !bar || !scale || !fieldMessage || !validateClassification(artifact)) throw new Error('Invalid classification interface');
  const error = fieldError(fieldMessage);
  const lookup = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const slider = lookup('thresholdSlider');
  const threshold = lookup('threshold');
  const percent = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { style: 'percent', maximumFractionDigits: 2 });
  const exact = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumSignificantDigits: 21 });
  let hasProfile = false;
  let announcement = '';
  const fields = Object.fromEntries(['probability', 'outcome', 'explanation', 'detail', 'scenario', 'model', 'baseline']
    .map(key => [key, indicator.querySelector<HTMLElement>('[data-class-' + key + ']')!]));

  const clear = () => {
    feedback.textContent = '';
    feedback.classList.remove('ml-sr-feedback');
    indicator.hidden = true;
    error.clear();
  };
  const announce = (text: string) => {
    feedback.classList.add('ml-sr-feedback');
    if (feedback.textContent !== text) feedback.textContent = text;
  };
  const showResult = (submit: boolean) => {
    const inputs = Object.fromEntries(CLASS_FIELDS.filter(key => lookup(key).value !== '').map(key => [
      key, key === 'genero' ? lookup(key).value : lookup(key).valueAsNumber,
    ]));
    const result = classify(artifact, lookup('scenario').value, lookup('model').value, inputs, threshold.valueAsNumber);
    if (!result.ok) {
      clear();
      if (submit) hasProfile = false;
      const { field, code } = result.error;
      const fieldName = field === 'threshold' ? l('Limiar', 'Threshold') : field && label(en, field);
      const message = (fieldName ? fieldName + ': ' : '') + l('Confira o valor e o domínio aceito.', 'Check the value and accepted domain.') + ' (' + code + ')';
      if (field && (field === 'threshold' || CLASS_FIELDS.some(key => key === field))) {
        const control = lookup(field);
        const alreadyFocused = document.activeElement === control;
        error.show(control, message, submit);
        if (submit && alreadyFocused) announce(message);
      } else if (submit) feedback.textContent = message;
      return;
    }
    if (submit) hasProfile = true;
    error.clear();
    const baseline = artifact.scenarios[result.scenarioId].models['dummy-prior'].probability;
    const copy = decisionCopy(result.probability, result.threshold, en);
    announcement = copy.announcement;
    if (!feedback.classList.contains('ml-sr-feedback')) feedback.textContent = '';
    if (submit) announce(announcement + l(' Limiar: ', ' Threshold: ') + exact.format(result.threshold) + '.');
    fields.probability.textContent = copy.displayed;
    fields.outcome.textContent = copy.outcome;
    fields.explanation.textContent = copy.explanation;
    fields.detail.textContent = copy.detail;
    fields.detail.hidden = !copy.detail;
    fields.scenario.textContent = label(en, result.scenarioId);
    fields.model.textContent = label(en, result.modelId);
    fields.baseline.textContent = percent.format(baseline);
    bar.style.setProperty('--score', result.probability * 100 + '%');
    bar.style.setProperty('--threshold', result.threshold * 100 + '%');
    scale.textContent = l('Limiar: ', 'Threshold: ') + copy.limit;
    indicator.hidden = false;
  };

  form.addEventListener('input', event => {
    if (event.target === slider || event.target === threshold) {
      if (event.target === slider) threshold.value = slider.value;
      else if (probability(threshold.valueAsNumber)) slider.value = threshold.value;
      slider.setAttribute('aria-valuetext', percent.format(slider.valueAsNumber));
      if (!probability(threshold.valueAsNumber)) {
        clear();
        error.show(threshold, l('Use um limiar de 0 a 1.', 'Enter a threshold from 0 to 1.'), false);
      } else if (hasProfile) showResult(false);
      else error.clear();
      updateCharts();
      return;
    }
    hasProfile = false;
    clear();
  });
  form.addEventListener('change', event => {
    if (event.target === lookup('example')) {
      const profile = presets[lookup('example').value as keyof typeof presets];
      profile?.forEach((value, i) => { lookup(CLASS_FIELDS[i]).value = String(value); });
    }
    if (event.target === threshold || event.target === slider) {
      if (probability(threshold.valueAsNumber)) {
        const update = l('Limiar da avaliação: ', 'Evaluation threshold: ') + exact.format(threshold.valueAsNumber) + '.';
        announce(hasProfile && !indicator.hidden ? update + ' ' + announcement : update);
      } else announce(fieldMessage.textContent ?? '');
    } else {
      hasProfile = false;
      clear();
      updateCharts();
    }
  });
  form.addEventListener('submit', event => { event.preventDefault(); showResult(true); });
  form.addEventListener('reset', () => queueMicrotask(() => {
    threshold.value = String(DEFAULT_THRESHOLD);
    slider.value = threshold.value;
    slider.setAttribute('aria-valuetext', percent.format(slider.valueAsNumber));
    hasProfile = false;
    clear();
    feedback.textContent = l('Formulário e limiar restaurados.', 'Form and threshold reset.');
    updateCharts();
  }));
  slider.setAttribute('aria-valuetext', percent.format(slider.valueAsNumber));
  form.hidden = false;
}
