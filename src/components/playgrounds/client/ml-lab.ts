import { probability, type ClassModel } from '../../../lib/playgrounds/ml/classification';
import { SCENARIOS, type Model } from '../../../lib/playgrounds/ml/contract';
import { assessThreshold } from '../../../lib/playgrounds/ml/threshold';
import { AREAS, readVisualResource, type Area, type AreaData, type Experiment, type Exploration } from '../../../lib/playgrounds/ml/visual-data';
import { label, labText } from '../ml-copy';
import { classificationChart, explorationCharts, regressionChart } from './ml-chart-models';
import { renderChart } from './ml-charts';
import { chartGuides } from '../ml-guidance';

export function initializeLab() {
  const root = document.querySelector<HTMLElement>('[data-ml-lab]');
  const tablist = root?.querySelector<HTMLElement>('[data-lab-tabs]');
  const regForm = root?.querySelector<HTMLFormElement>('[data-ml-form]');
  const classForm = root?.querySelector<HTMLFormElement>('[data-class-form]');
  if (!root || !tablist || !regForm || !classForm) return;
  const en = document.documentElement.lang === 'en';
  const l = labText(en);
  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[data-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-area]'));
  const cache: Partial<AreaData> = {};
  const pending = new Set<Area>();
  let active: Area = 'regression';
  let enhancedClass = false;
  let scheduled = 0;

  const query = <T extends HTMLElement>(from: HTMLElement, selector: string) => from.querySelector<T>(selector)!;
  const pane = (area: Area) => panels.find(item => item.dataset.area === area)!;
  const select = (from: HTMLElement, attr: string) => query<HTMLSelectElement>(from, '[' + attr + ']').value;
  const choice = (form: HTMLFormElement, key: string) => form.elements.namedItem(key) as HTMLInputElement;
  const scenario = (value: string) => SCENARIOS.find(id => id === value) ?? SCENARIOS[0];

  function render() {
    const panel = pane(active);
    const host = query<HTMLElement>(panel, '[data-charts]');
    const mode = select(panel, 'data-chart');
    const classMetrics = query<HTMLElement>(panel, '[data-threshold-metrics]');
    let charts;
    if (active === 'exploration' && cache.exploration) {
      query<HTMLElement>(panel, '[data-attribute-control]').hidden = mode !== 'histogram';
      query<HTMLElement>(panel, '[data-feature-control]').hidden = mode !== 'features';
      for (const node of panel.querySelectorAll<HTMLElement>('[data-axis-control]')) node.hidden = mode !== 'scatter';
      const experiment = select(panel, 'data-experiment') as Experiment;
      const chosenScenario = scenario(select(panel, 'data-eda-scenario'));
      const data = cache.exploration[experiment][chosenScenario];
      const axis = (name: string) => {
        const value = select(panel, 'data-axis="' + name + '"');
        return value === 'target' ? data.correlation.target : value;
      };
      const attribute = select(panel, mode === 'features' ? 'data-feature' : 'data-attribute') as keyof Exploration['histograms'];
      charts = explorationCharts(data, mode, attribute, axis('x'), axis('y'), en, chosenScenario);
    }
    if (active === 'regression' && cache.regression) {
      query<HTMLElement>(panel, '[data-fold-control]').hidden = mode !== 'folds';
      const data = cache.regression[scenario(choice(regForm!, 'scenario').value)];
      const model = choice(regForm!, 'model').value as Model;
      const summary = query<HTMLElement>(panel, '[data-regression-metrics]');
      const format = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 4 });
      const { test, cvMean } = data.models[model].metrics;
      summary.replaceChildren(...([['r2', 'R²'], ['mae', 'MAE'], ['rmse', 'RMSE']] as const).map(([key, title]) => {
        const group = document.createElement('div');
        const term = document.createElement('dt');
        const main = document.createElement('dd');
        const cv = document.createElement('dd');
        term.textContent = title;
        main.textContent = l('Teste: ', 'Holdout: ') + format.format(test[key]);
        cv.textContent = l('Média CV: ', 'CV mean: ') + format.format(cvMean[key]);
        group.append(term, main, cv);
        return group;
      }));
      summary.hidden = false;
      charts = [regressionChart(data, mode, model, en, select(panel, 'data-fold') as 'r2' | 'mae' | 'rmse')];
    }
    if (active === 'classification' && cache.classification) {
      const data = cache.classification[scenario(choice(classForm!, 'scenario').value)];
      const model = choice(classForm!, 'model').value as ClassModel;
      const selected = choice(classForm!, 'threshold').valueAsNumber;
      if (!probability(selected)) {
        classMetrics.hidden = false;
        classMetrics.textContent = l('A avaliação e o gráfico aguardam um limiar válido (0 a 1).', 'Evaluation and the chart require a valid threshold (0 to 1).');
        host.replaceChildren();
        return;
      }
      const threshold = selected;
      const metrics = assessThreshold(data.models[model].thresholdCounts.rows, threshold);
      const format = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 4 });
      classMetrics.hidden = false;
      classMetrics.textContent = l('Métricas do teste para o limiar ', 'Holdout metrics at threshold ') + format.format(threshold) + ': '
        + (['accuracy', 'balancedAccuracy', 'precision', 'recall', 'specificity', 'f1'] as const)
          .map(key => label(en, key) + ' ' + format.format(metrics[key])).join(' · ');
      charts = [classificationChart(data, mode, model, threshold, en)];
    }
    if (charts) {
      host.replaceChildren(...charts.map((chart, index) => {
        const view = document.createElement('section');
        renderChart(view, chart, en, `ml-chart-${active}-${index}`, index === 0 ? chartGuides[mode]?.[en ? 1 : 0] : undefined);
        return view;
      }));
    }
  }

  const schedule = () => {
    if (scheduled) cancelAnimationFrame(scheduled);
    scheduled = requestAnimationFrame(() => { scheduled = 0; render(); });
  };
  function save<A extends Area>(area: A, data: AreaData[A]) { cache[area] = data; }

  async function load(area: Area) {
    const panel = pane(area);
    const status = query<HTMLElement>(panel, '[data-load-status]');
    const retry = query<HTMLButtonElement>(panel, '[data-retry]');
    if ((cache[area] && (area !== 'classification' || enhancedClass)) || pending.has(area)) return;
    pending.add(area);
    status.textContent = l('Carregando séries exportadas…', 'Loading exported series…');
    if (!retry.hidden) retry.setAttribute('aria-disabled', 'true');
    try {
      const data = cache[area] ? Promise.resolve() : fetch('/ml-data/' + area + '.json').then(async response => {
        if (!response.ok) throw new Error('Visualization request failed');
        save(area, readVisualResource(area, await response.json()));
      });
      const engine = area === 'classification' && !enhancedClass
        ? import('./ml-classification').then(module => {
          module.initializeClassification(classForm!, en, schedule);
          enhancedClass = true;
        })
        : Promise.resolve();
      const results = await Promise.allSettled([data, engine]);
      if (results.some(result => result.status === 'rejected')) throw new Error('Lab resource unavailable');
      status.textContent = '';
      if (active === area) render();
      if (document.activeElement === retry) query<HTMLSelectElement>(panel, '[data-chart]').focus();
      retry.hidden = true;
    } catch {
      status.textContent = l('Parte dos recursos desta área não pôde ser carregada.', 'Some resources for this area could not be loaded.');
      retry.hidden = false;
    } finally {
      retry.removeAttribute('aria-disabled');
      pending.delete(area);
    }
  }

  function activate(area: Area) {
    active = area;
    tabs.forEach(tab => {
      const selected = tab.dataset.tab === area;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.area !== area; });
    render();
    void load(area);
  }
  for (const panel of panels) {
    const area = panel.dataset.area as Area;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'ml-tab-' + area);
    panel.tabIndex = 0;
    query<HTMLElement>(panel, '[data-visuals]').hidden = false;
    query(panel, '[data-retry]').addEventListener('click', () => void load(area));
    panel.addEventListener('change', event => {
      if (event.target instanceof HTMLSelectElement && !event.target.closest('[data-class-form]')) schedule();
    });
  }
  regForm.addEventListener('reset', () => schedule());
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', () => activate(AREAS[index]));
    tab.addEventListener('keydown', event => {
      const { key } = event;
      const next = key === 'Home' ? 0 : key === 'End' ? tabs.length - 1
        : key === 'ArrowRight' ? (index + 1) % tabs.length : key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : -1;
      if (next >= 0) {
        event.preventDefault();
        tab.tabIndex = -1;
        tabs[next].tabIndex = 0;
        tabs[next].focus();
      }
    });
  }
  tablist.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget instanceof Node && tablist.contains(relatedTarget)) return;
    tabs.forEach(tab => { tab.tabIndex = tab.dataset.tab === active ? 0 : -1; });
  });
  tablist.hidden = false;
  activate('regression');
}
