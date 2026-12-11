import { axisTicks, chartDomains, type Chart, type Point } from '../../../lib/playgrounds/ml/chart';
import { labText } from '../ml-copy';
import { confusionSummary } from './ml-result';

const ns = 'http://www.w3.org/2000/svg';
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number> = {}) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
function html<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function figure(chart: Chart, tiny: Intl.NumberFormat) {
  const node = svg('svg', { viewBox: '0 0 400 235', 'aria-hidden': 'true', focusable: 'false', class: 'ml-chart-svg' });
  const { x, y } = chartDomains(chart);
  const left = 59, right = 373, top = 17, bottom = 193;
  const scale = (value: number, [min, max]: Point, from: number, to: number) => from + (value - min) / (max - min) * (to - from);
  const sx = (value: number) => scale(value, x, left, right);
  const sy = (value: number) => scale(value, y, bottom, top);
  const line = (x1: number, y1: number, x2: number, y2: number, css: string) => svg('line', { x1, y1, x2, y2, class: css });
  const tick = (value: number, horizontal: boolean, label = tiny.format(value)) => {
    const text = svg('text', horizontal
      ? { x: sx(value), y: bottom + 22, 'text-anchor': 'middle' }
      : { x: left - 6, y: sy(value) + 4, 'text-anchor': 'end' });
    text.textContent = label;
    node.append(text);
  };
  for (const v of axisTicks(y, chart.integerY)) {
    node.append(line(left, sy(v), right, sy(v), 'ml-gridline'));
    tick(v, false);
  }
  if (chart.categories) chart.categories.forEach((category, i) => tick(i, true, category));
  else for (const v of axisTicks(x, chart.integerX)) tick(v, true);
  const base = sy(Math.max(y[0], Math.min(y[1], 0)));
  node.append(line(left, top, left, bottom, 'ml-axis'), line(left, base, right, base, 'ml-axis'));
  const bars = chart.series?.filter(series => series.kind === 'bars') ?? [];
  chart.series?.forEach((series, index) => {
    const group = svg('g', { class: series.reference ? 'ml-reference' : 'ml-series-' + index % 4 });
    if (series.kind === 'line') {
      group.append(svg('polyline', { points: series.points.map(([xv, yv]) => sx(xv) + ',' + sy(yv)).join(' '), fill: 'none' }));
    } else if (series.kind === 'points') {
      for (const [xv, yv] of series.points) {
        group.append(series.marker === 'square' ? svg('rect', { x: sx(xv) - 4, y: sy(yv) - 4, width: 8, height: 8 })
          : svg('circle', { cx: sx(xv), cy: sy(yv), r: series.points.length > 80 ? 2 : 4 }));
      }
    } else {
      const slot = bars.indexOf(series);
      series.points.forEach(([xv, yv], i) => {
        const [a, b] = series.edges ? [series.edges[i], series.edges[i + 1]] : [xv - 0.4, xv + 0.4];
        const width = (sx(b) - sx(a)) / bars.length;
        group.append(svg('rect', { x: sx(a) + width * slot + 1, width: Math.max(1, width - 2),
          y: Math.min(base, sy(yv)), height: Math.abs(sy(yv) - base) }));
      });
    }
    node.append(group);
  });
  if (chart.vertical) node.append(line(sx(chart.vertical.value), top, sx(chart.vertical.value), bottom, 'ml-threshold-line'));
  return node;
}

function tableFor(data: NonNullable<Chart['table']>, chart: Chart, format: Intl.NumberFormat, en: boolean) {
  const table = html('table');
  const head = html('thead');
  const heading = html('tr');
  for (const value of data.columns) {
    const cell = html('th', value);
    cell.scope = 'col';
    heading.append(cell);
  }
  head.append(heading);
  const body = html('tbody');
  data.rows.forEach((row, index) => {
    const tr = html('tr');
    row.forEach((value, i) => {
      const cell = html(i === 0 ? 'th' : 'td', value === null ? '—' : typeof value === 'number' ? format.format(value) : value);
      if (i === 0) cell.setAttribute('scope', 'row');
      const heat = chart.heatmap?.[index]?.[i - 1];
      if (typeof heat === 'number') {
        cell.dataset.correlation = heat < 0 ? 'negative' : 'positive';
        cell.style.setProperty('--strength', Math.round(Math.abs(heat) * 38) + '%');
      }
      if (typeof value === 'number') cell.dataset.value = String(value);
      tr.append(cell);
    });
    body.append(tr);
  });
  table.append(html('caption', chart.title), head, body);
  const region = html('div');
  region.className = 'table-scroll';
  region.setAttribute('role', 'region');
  region.setAttribute('aria-label', chart.title);
  region.tabIndex = 0;
  region.append(table);
  const block = html('div');
  block.append(region);
  const hint = html('p', en ? 'Scroll the table sideways if needed.' : 'Se necessário, role a tabela na horizontal.');
  hint.className = 'ml-table-hint';
  block.prepend(hint);
  return block;
}

function scaleLabels(labels: readonly string[]) {
  const scale = html('div');
  scale.className = 'ml-correlation-scale';
  scale.append(...labels.map(label => html('span', label)));
  return scale;
}

function divergingChart(rows: NonNullable<Chart['diverging']>, fmt: Intl.NumberFormat, en: boolean) {
  const list = html('dl');
  list.className = 'ml-diverging';
  for (const { label, value } of rows) {
    const row = html('div');
    const reading = html('dd', value === null ? '—' : fmt.format(value));
    const track = html('span');
    track.className = 'ml-diverging-track';
    track.setAttribute('aria-hidden', 'true');
    const bar = html('i');
    if (value !== null) {
      bar.style.setProperty('--bar-size', Math.abs(value) * 50 + '%');
      bar.dataset.direction = value < 0 ? 'negative' : 'positive';
    }
    track.append(bar);
    reading.prepend(track);
    row.append(html('dt', label), reading);
    list.append(row);
  }
  const wrapper = html('div');
  wrapper.className = 'ml-diverging-plot';
  wrapper.append(html('p', en ? 'Pearson r · negative to positive' : 'Pearson r · de negativo a positivo'), scaleLabels(['−1', '0', '+1']), list);
  return wrapper;
}

function confusionCards(matrix: NonNullable<Chart['confusion']>, en: boolean) {
  const l = labText(en);
  const integer = new Intl.NumberFormat(en ? 'en' : 'pt-BR');
  const percent = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { style: 'percent', maximumFractionDigits: 2 });
  const summary = confusionSummary(matrix);
  const block = html('div');
  block.className = 'ml-confusion';
  const totals = html('dl');
  totals.className = 'ml-result-facts';
  for (const [title, n, rate] of [
    [l('Observações avaliadas', 'Observations evaluated'), summary.total, null],
    [l('Acertos', 'Correct predictions'), summary.correct, summary.correctRate],
    [l('Erros', 'Incorrect predictions'), summary.incorrect, summary.incorrectRate],
  ] as const) {
    const group = html('div');
    group.append(html('dt', title), html('dd', integer.format(n) + (rate === null ? '' : ' · ' + percent.format(rate))));
    totals.append(group);
  }
  const cells = html('dl');
  cells.className = 'ml-confusion-cells';
  for (const [key, title, guide] of [
    ['tn', l('Verdadeiros negativos', 'True negatives'), l('Negativos identificados corretamente.', 'Negatives correctly identified.')],
    ['fp', l('Falsos positivos', 'False positives'), l('Negativos classificados como positivos.', 'Negatives predicted as positive.')],
    ['fn', l('Falsos negativos', 'False negatives'), l('Positivos classificados como negativos.', 'Positives predicted as negative.')],
    ['tp', l('Verdadeiros positivos', 'True positives'), l('Positivos identificados corretamente.', 'Positives correctly identified.')],
  ] as const) {
    const group = html('div');
    group.dataset.correct = String(key === 'tn' || key === 'tp');
    group.append(html('dt', title + ' (' + key.toUpperCase() + ')'), html('dd', integer.format(matrix[key])), html('dd', guide));
    cells.append(group);
  }
  block.append(totals, cells);
  return block;
}

export function renderChart(host: HTMLElement, chart: Chart, en: boolean, id: string, guide?: string) {
  const format = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 6 });
  const tiny = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 2, notation: 'compact' });
  const title = html('h4', chart.title);
  title.id = id + '-title';
  host.setAttribute('aria-labelledby', title.id);
  const contents: Node[] = [title];
  if (chart.note) contents.push(html('p', chart.note));
  if (guide) {
    const reading = html('p', guide);
    reading.className = 'ml-chart-guide';
    reading.id = id + '-description';
    host.setAttribute('aria-describedby', reading.id);
    contents.push(reading);
  }
  if (chart.diverging) contents.push(divergingChart(chart.diverging, new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 4, signDisplay: 'exceptZero' }), en));
  if (chart.confusion) contents.push(confusionCards(chart.confusion, en));
  if (chart.heatmap) contents.push(scaleLabels([
    en ? '−1 · negative' : '−1 · negativa', en ? '0 · weak linear association' : '0 · associação linear fraca', en ? '+1 · positive' : '+1 · positiva',
  ]));
  if (chart.series) {
    const plot = html('figure');
    plot.setAttribute('aria-labelledby', title.id);
    plot.append(figure(chart, tiny));
    const legend = html('figcaption');
    legend.className = 'ml-chart-legend';
    if (chart.x && chart.y) legend.append(html('span', 'X: ' + chart.x + ' · Y: ' + chart.y));
    chart.series.forEach((series, i) => {
      const swatch = html('span', series.name);
      swatch.className = (series.reference ? 'ml-reference' : 'ml-series-' + i % 4) + (series.marker ? ' ml-square-key' : '');
      legend.append(swatch);
    });
    if (chart.vertical) legend.append(html('span', chart.vertical.label + ': ' + format.format(chart.vertical.value)));
    plot.append(legend);
    contents.push(plot);
  }
  if (chart.table) {
    const data = chart.table;
    if (chart.heatmap) contents.push(tableFor(data, chart, format, en));
    else {
      const details = html('details');
      details.append(html('summary', en ? 'View chart values' : 'Ver valores do gráfico'));
      details.addEventListener('toggle', () => {
        if (details.open && details.children.length === 1) details.append(tableFor(data, chart, format, en));
      });
      contents.push(details);
    }
  }
  host.replaceChildren(...contents);
}
