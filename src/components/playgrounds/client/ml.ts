import { MODELS, SCENARIOS, predict, validateArtifact } from '../../../lib/playgrounds/ml/contract';
import snapshot from '../../../lib/playgrounds/ml/models.json';
import { label } from '../ml-copy';
import { fieldError } from './field-error';

export function initializeMlPlayground() {
  const en = document.documentElement.lang === 'en';
  const root = document.querySelector('[data-ml-playground]');
  const form = root?.querySelector<HTMLFormElement>('[data-ml-form]');
  const fallback = root?.querySelector<HTMLElement>('[data-ml-fallback]');
  const feedback = form?.querySelector<HTMLElement>('[data-ml-feedback]');
  const limits = form?.querySelector<HTMLElement>('#ml-limits');
  const precision = form?.querySelector<HTMLDetailsElement>('[data-ml-precision]');
  const full = form?.querySelector<HTMLElement>('[data-ml-values]');
  const resultCard = form?.querySelector<HTMLElement>('[data-ml-result]');
  const estimate = form?.querySelector<HTMLElement>('[data-ml-estimate]');
  const context = form?.querySelector<HTMLElement>('[data-ml-context]');
  const message = form?.querySelector<HTMLElement>('#ml-reg-field-error');
  if (!root || !form || !fallback || !feedback || !limits || !precision || !full || !resultCard || !estimate || !context || !message || !validateArtifact(snapshot)) return;
  const error = fieldError(message);
  const control = (key: string) => form.elements.namedItem(key) as HTMLInputElement | HTMLSelectElement;
  const names: Record<string, string> = { idade: (en ? "Age" : 'Idade'), peso: (en ? "Weight" : 'Peso'), altura: (en ? "Height" : 'Altura'), genero: (en ? "Synthetic category" : 'Categoria sintética'), imc: (en ? "BMI" : 'IMC') };
  const formatter = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 16 });
  const display = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 4 });
  const clearResult = () => { precision.hidden = resultCard.hidden = true; feedback.textContent = ''; feedback.classList.remove('ml-sr-feedback'); };

  function configuration() {
    const scenario = SCENARIOS.find(id => id === control('scenario').value) ?? SCENARIOS[0];
    const model = MODELS.find(id => id === control('model').value) ?? MODELS[0];
    return { scenario, model };
  }
  const report = (field: HTMLElement, text: string) => {
    const alreadyFocused = document.activeElement === field;
    error.show(field, text);
    if (alreadyFocused) feedback.textContent = text;
  };
  const showLimits = () => {
    const { scenario, model } = configuration();
    const multi = model === 'linear-multivariada';
    for (const group of form.querySelectorAll<HTMLElement>('[data-ml-multi]')) group.hidden = !multi;
    control('idade').disabled = control('genero').disabled = !multi;
    const { domains } = snapshot.scenarios[scenario].models[model];
    limits.textContent = (en ? "Inclusive training limits — " : 'Limites inclusivos do treino — ') + Object.entries(domains)
      .map(([key, [min, max]]) => names[key] + (en ? " from " : ' de ') + formatter.format(min) + (en ? " to " : ' a ') + formatter.format(max)).join(' · ');
  };
  form.addEventListener('input', () => {
    error.clear();
    clearResult();
  });
  form.addEventListener('change', event => {
    clearResult();
    if (event.target === control('scenario') || event.target === control('model')) {
      error.clear();
      showLimits();
    }
    if (event.target !== control('example') || !control('example').value) return;
    control('idade').value = '42';
    control('peso').value = control('example').value === 'invalid' ? '0' : '78';
    control('altura').value = '175';
    control('genero').value = 'F';
    error.clear();
    clearResult();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    error.clear();
    clearResult();
    const { scenario, model } = configuration();
    const values: Record<string, number | string> = {};
    const fields = model === 'linear-imc' ? ['peso', 'altura'] : ['idade', 'peso', 'altura', 'genero'];
    for (const key of fields) {
      const field = control(key);
      if (!field.value) {
        report(field, (en ? 'Enter ' : 'Preencha ') + names[key] + (en ? ' to continue.' : ' para continuar.'));
        return;
      }
      values[key] = field instanceof HTMLInputElement ? field.valueAsNumber : field.value;
    }
    const result = predict(snapshot, scenario, model, values);
    if (result.ok) {
      const baseline = snapshot.scenarios[scenario].baseline.constant;
      const delta = result.prediction - baseline;
      estimate.textContent = display.format(result.prediction);
      context.textContent = 'Baseline ' + display.format(baseline) + ' · Δ ' + display.format(delta)
        + ' · ' + label(en, model) + ' · ' + label(en, scenario);
      feedback.classList.add('ml-sr-feedback');
      feedback.textContent = (en ? 'Synthetic prediction ' : 'Predição sintética ') + estimate.textContent
        + (en ? '. Training baseline: ' : '. Baseline do treino: ') + display.format(baseline) + '.';
      resultCard.hidden = false;
      full.textContent = JSON.stringify({ prediction: result.prediction, baseline, difference: delta }, null, 2);
      precision.hidden = false;
      return;
    }
    const key = result.error.field;
    const text = key
      ? names[key] + (en ? " does not meet the model domain or format (" : ' não atende ao domínio ou ao formato do modelo (') + result.error.code + ').'
      : (en ? "Inference is unavailable (" : 'A inferência está indisponível (') + result.error.code + ').';
    const target = key === 'imc' ? 'peso' : key;
    if (target && fields.includes(target)) report(control(target), text);
    else feedback.textContent = text;
  });
  form.addEventListener('reset', () => queueMicrotask(() => {
    error.clear();
    clearResult();
    showLimits();
    feedback.textContent = (en ? "Form restored." : 'Formulário restaurado.');
  }));
  showLimits();
  fallback.hidden = true;
  form.hidden = false;
}
