import { extent, indexed, paired, type Chart, type Series } from '../../../lib/playgrounds/ml/chart.ts';
import type { Scenario } from '../../../lib/playgrounds/ml/contract.ts';
import { CLASS_MODELS, type ClassModel } from '../../../lib/playgrounds/ml/classification.ts';
import { assessThreshold } from '../../../lib/playgrounds/ml/threshold.ts';
import { REG_MODELS, STABLE_METRICS, type Exploration, type RegSeries, type ClassSeries, type RegModel } from '../../../lib/playgrounds/ml/visual-data.ts';
import { graphics, label, labText } from '../ml-copy.ts';

const series = (name: string, points: Series['points'], kind: Series['kind'] = 'points', reference = false): Series =>
  ({ name, kind, points, reference });
const diagonal = (name: string, [a, b]: readonly [number, number]): Series => series(name, [[a, a], [b, b]], 'line', true);
const chartTitle = (en: boolean, area: keyof typeof graphics, mode: string) => {
  const item = graphics[area].find(row => row[0] === mode);
  return item ? item[en ? 2 : 1] : mode;
};

function histogram(title: string, x: string, y: string, data: { edges: number[]; counts: number[] }, note: string): Chart {
  const points = data.counts.map((n, i) => [(data.edges[i] + data.edges[i + 1]) / 2, n] as const);
  return { title, note, x, y, integerY: true, series: [{ ...series(y, points, 'bars'), edges: data.edges }],
    table: { columns: [x + ' (min)', x + ' (max)', y], rows: data.counts.map((n, i) => [data.edges[i], data.edges[i + 1], n]) } };
}

function scatter(data: Exploration, x: string, y: string, en: boolean, title: string, note: string): Chart {
  const labels = [label(en, x), label(en, y)];
  const values = data.scatter.rows.map(row => [Number(row[data.scatter.columns.indexOf(x)]), Number(row[data.scatter.columns.indexOf(y)])] as const);
  return { title, note, x: labels[0], y: labels[1], integerX: x === 'classe' || x === 'idade', integerY: y === 'classe' || y === 'idade', series: [series(en ? 'Exported sample' : 'Amostra exportada', values)],
    table: { columns: labels, rows: values.map(row => [...row]) } };
}

export function explorationCharts(data: Exploration, mode: string, field: keyof Exploration['histograms'], x: string, y: string, en: boolean, scenario: Scenario): Chart[] {
  const l = labText(en);
  const title = chartTitle(en, 'exploration', mode);
  const population = label(en, scenario) + ' · ' + l('Treino sintético: ', 'Synthetic training split: ')
    + new Intl.NumberFormat(en ? 'en' : 'pt-BR').format(data.split.count);
  const n = l('Contagem', 'Count');
  const attribute = label(en, field);
  const sample = l('Amostra PCG64 determinística sem reposição: ', 'Deterministic PCG64 sample without replacement: ')
    + data.scatter.sampling.visualCount + ' / ' + data.scatter.sampling.populationCount
    + l(' registros do treino.', ' training rows.');
  const map = (keys: string[]) => keys.map(id => label(en, id));
  const correlation = data.correlation;
  switch (mode) {
    case 'correlation': return [{ title, note: population + l('. Associação não implica causalidade. A categoria entra como F = 0 e M = 1.', '. Association does not imply causation. Category is encoded as F = 0 and M = 1.'),
      heatmap: correlation.values,
      table: { columns: [l('Atributo', 'Feature'), ...map(correlation.columns)], rows: correlation.values.map((row, i) => [label(en, correlation.columns[i]), ...row]) } }];
    case 'target': {
      const values = Object.entries(correlation.withTarget).filter(([key]) => key !== correlation.target);
      return [{ title, note: population + (scenario === 'sem-sinal'
        ? l('. Pequenas associações amostrais podem ocorrer sem relação geradora.', '. Small sample associations can occur without a generating relationship.')
        : l('. Os coeficientes descrevem a relação linear de cada atributo com o alvo sintético.', '. The coefficients describe each feature’s linear association with the synthetic target.')),
        diverging: values.map(([key, value]) => ({ label: label(en, key), value })),
        table: { columns: [l('Atributo', 'Feature'), 'Pearson r'], rows: values.map(([key, value]) => [label(en, key), value]) } }];
    }
    case 'scatter': return [scatter(data, x, y, en, title, sample)];
    case 'categories': {
      const counts = Object.entries(data.categoryCounts);
      return [{ title, note: population, x: label(en, 'genero'), y: n, integerY: true, categories: counts.map(([category]) => category),
        series: [series(n, indexed(counts.map(([, value]) => value)), 'bars')],
        table: { columns: [label(en, 'genero'), n, '%'], rows: counts.map(([category, value]) => [category, value, value / data.split.count * 100]) } }];
    }
    case 'features': return [
      histogram(title, label(en, 'imc'), n, data.histograms.imc, population + l('. IMC = peso (kg) ÷ altura² (m²). Atributo sintético sem categorias clínicas.', '. BMI = weight (kg) ÷ height² (m²). A synthetic feature without clinical categories.')),
      scatter(data, field === 'altura' ? 'altura' : 'peso', 'imc', en, l('IMC e medidas de origem', 'BMI and source measurements'), sample),
    ];
    default: return [histogram(title, attribute, n, data.histograms[field], population + l('. As bordas e contagens mostram a distribuição observada no treino.', '. Exported edges and counts describe the training distribution.'))];
  }
}

export function regressionChart(data: RegSeries, mode: string, model: RegModel, en: boolean, foldMetric: 'r2' | 'mae' | 'rmse'): Chart {
  const l = labText(en);
  const title = chartTitle(en, 'regression', mode);
  const { prediction, residual, residualHistogram } = data.models[model];
  const predicted = l('Índice predito', 'Predicted index');
  const observed = l('Índice observado', 'Observed index');
  const error = l('Resíduo (observado − predito)', 'Residual (observed − predicted)');
  const n = l('Holdout sintético: ', 'Synthetic holdout: ') + data.split.count;
  const selected = label(en, model);
  switch (mode) {
    case 'residual': {
      const points = paired(prediction, residual);
      return { title, note: n + '. ' + selected, x: predicted, y: error, yDomain: extent(residual, true),
        series: [series(selected, points), series('0', [[Math.min(...prediction), 0], [Math.max(...prediction), 0]], 'line', true)],
        table: { columns: [predicted, error], rows: points } };
    }
    case 'residualHistogram': return histogram(title, error, l('Contagem', 'Count'), residualHistogram, n + '. ' + selected);
    case 'fit': return { title, note: n + l('. A reta foi ajustada com o conjunto de treino.', '. The line was fitted on the training split.'),
      x: label(en, 'imc'), y: observed, series: [series(observed, paired(data.imc, data.observed)),
        series(label(en, 'linear-imc'), paired(data.imcFit.x, data.imcFit.prediction), 'line', true)],
      table: { columns: [l('Série', 'Series'), label(en, 'imc'), observed], rows: [
        ...paired(data.imc, data.observed).map(row => [observed, ...row]),
        ...paired(data.imcFit.x, data.imcFit.prediction).map(row => [label(en, 'linear-imc'), ...row]),
      ] } };
    case 'r2':
    case 'errors': {
      const metrics = mode === 'r2' ? ['r2'] as const : ['mae', 'rmse'] as const;
      const metricName = (id: string) => id === 'r2' ? 'R²' : id.toUpperCase();
      return { title, note: n + l('. Modelos em ordem: baseline, multivariada e IMC.', '. Models in order: baseline, multivariate and BMI.'),
        x: l('Modelo', 'Model'), y: metrics.map(metricName).join(' / '),
        categories: ['1', '2', '3'], series: metrics.map(key => series(metricName(key), indexed(REG_MODELS.map(id => data.models[id].metrics.test[key])), 'bars')),
        table: { columns: ['#', l('Modelo', 'Model'), ...metrics.map(metricName)],
          rows: REG_MODELS.map((id, i) => [i + 1, label(en, id), ...metrics.map(key => data.models[id].metrics.test[key])]) } };
    }
    case 'folds': {
      const name = foldMetric === 'r2' ? 'R²' : foldMetric.toUpperCase();
      const labelFold = l('Fold de validação', 'Validation fold');
      return { title, note: l('Cinco folds do treino. DP amostral e média são do artefato.', 'Five training folds. Sample SD and mean are exported values.'),
        x: labelFold, y: name, categories: ['1', '2', '3', '4', '5'],
        series: REG_MODELS.map(id => series(label(en, id), indexed(data.models[id].metrics.folds.map(entry => entry[foldMetric])), 'bars')),
        table: { columns: [l('Modelo', 'Model'), '1', '2', '3', '4', '5', l('Média', 'Mean'), l('DP amostral', 'Sample SD')],
          rows: REG_MODELS.map(id => { const m = data.models[id].metrics; return [label(en, id), ...m.folds.map(entry => entry[foldMetric]), m.cvMean[foldMetric], m.cvSampleStd[foldMetric]]; }) } };
    }
    default: {
      const domain = extent([...prediction, ...data.observed], true);
      return { title, note: n + '. ' + selected, x: predicted, y: observed, xDomain: domain, yDomain: domain,
        series: [series(selected, paired(prediction, data.observed)), diagonal(l('Linha ideal', 'Ideal line'), domain)],
        table: { columns: [predicted, observed], rows: paired(prediction, data.observed) } };
    }
  }
}

export function classificationChart(data: ClassSeries, mode: string, model: ClassModel, threshold: number, en: boolean): Chart {
  const l = labText(en);
  const title = chartTitle(en, 'classification', mode);
  const d = data.models[model];
  const m = assessThreshold(d.thresholdCounts.rows, threshold);
  const n = l('Holdout sintético: ', 'Synthetic holdout: ') + m.total + '. ';
  const labelThreshold = l('Limiar', 'Threshold');
  const score = l('Probabilidade estimada', 'Estimated probability');
  const observed = l('Frequência observada da classe 1', 'Observed class 1 frequency');
  const unit = [0, 1] as const;
  const fmt = new Intl.NumberFormat(en ? 'en' : 'pt-BR', { maximumFractionDigits: 4 });
  const number = l('Contagem', 'Count');
  const tableCurve = (x: string, y: string, series: Series[], guide: string, metric: 'rocAuc' | 'averagePrecision') => ({
    title, note: n + label(en, metric) + ': ' + fmt.format(d.metrics.test[metric]) + ' · ' + guide, x, y, xDomain: unit, yDomain: unit,
    series, table: { columns: [l('Série', 'Series'), x, y], rows: series.flatMap(s => s.points.map(row => [s.name, ...row])) },
  });
  switch (mode) {
    case 'roc': {
      const x = l('Taxa de falsos positivos', 'False-positive rate');
      const y = l('Taxa de verdadeiros positivos', 'True-positive rate');
      return tableCurve(x, y, [
        ...CLASS_MODELS.map(id => series(label(en, id), paired(data.models[id].roc.fpr, data.models[id].roc.tpr), 'line')),
        diagonal(l('Diagrama de referência', 'Reference diagonal'), unit),
        series(labelThreshold, [[1 - m.specificity, m.recall]]),
      ], l('Marcador calculado no limiar selecionado.', 'Marker reflects the selected threshold.'), 'rocAuc');
    }
    case 'pr': {
      const prevalence = (m.tp + m.fn) / m.total;
      return tableCurve('Recall', label(en, 'precision'), [
        series(l('Prevalência', 'Prevalence'), [[0, prevalence], [1, prevalence]], 'line', true),
        ...CLASS_MODELS.slice().reverse().map(id => ({ ...series(label(en, id), paired(data.models[id].precisionRecall.recall, data.models[id].precisionRecall.precision)), marker: id === 'dummy-prior' ? 'square' as const : undefined })),
      ], l('AP pondera precisão por incrementos de recall.', 'AP weights precision by increases in recall.'), 'averagePrecision');
    }
    case 'distribution': {
      const { edges, countsByClass } = d.distribution;
      const centers = edges.slice(1).map((b, i) => (b + edges[i]) / 2);
      return { title, note: n + label(en, model), x: score, y: number, xDomain: unit, integerY: true,
        series: countsByClass.map((counts, i) => ({ ...series(l('Classe ', 'Class ') + i, paired(centers, counts), 'bars'), edges })),
        vertical: { value: threshold, label: labelThreshold },
        table: { columns: ['Min', 'Max', l('Classe 0', 'Class 0'), l('Classe 1', 'Class 1')],
          rows: centers.map((_, i) => [edges[i], edges[i + 1], countsByClass[0][i], countsByClass[1][i]]) } };
    }
    case 'metrics': return { title, note: n + l('ROC-AUC e AP: maior é melhor. Brier: menor é melhor. Métricas independentes do limiar.', 'Higher ROC-AUC and AP are better. Lower Brier is better. These metrics are threshold independent.'),
      x: l('Métrica', 'Metric'), y: l('Valor no teste', 'Holdout value'), yDomain: unit, categories: ['AUC', 'AP', 'Brier'],
      series: CLASS_MODELS.map(id => series(label(en, id), indexed(STABLE_METRICS.map(key => data.models[id].metrics.test[key])), 'bars')),
      table: { columns: [l('Modelo', 'Model'), ...STABLE_METRICS.map(key => label(en, key))],
        rows: CLASS_MODELS.map(id => [label(en, id), ...STABLE_METRICS.map(key => data.models[id].metrics.test[key])]) } };
    case 'calibration': {
      const points = d.calibration.flatMap(bin => bin.meanProbability === null || bin.observedFraction === null ? []
        : [[bin.meanProbability, bin.observedFraction] as const]);
      return { title, note: n + l('A curva descreve a amostra avaliada. Intervalos vazios aparecem na tabela.', 'The curve describes the evaluated sample. Empty bins appear in the table.'),
        x: l('Probabilidade média', 'Mean probability'), y: observed, xDomain: unit, yDomain: unit,
        series: [series(label(en, model), points), diagonal(l('Linha ideal', 'Ideal line'), unit)],
        table: { columns: ['Min', 'Max', score, observed, number], rows: d.calibration.map(bin => [bin.lower, bin.upper, bin.meanProbability, bin.observedFraction, bin.count]) } };
    }
    default: return { title, note: n + labelThreshold + ' ' + fmt.format(threshold) + l('. Linhas observadas; colunas preditas.', '. Observed rows; predicted columns.'), confusion: m,
      table: { columns: [l('Observado', 'Observed'), l('Predito 0', 'Predicted 0'), l('Predito 1', 'Predicted 1'), 'Total'],
        rows: [[l('Classe 0', 'Class 0'), m.tn + ' TN', m.fp + ' FP', m.tn + m.fp],
          [l('Classe 1', 'Class 1'), m.fn + ' FN', m.tp + ' TP', m.fn + m.tp], ['Total', m.tn + m.fn, m.fp + m.tp, m.total]] } };
  }
}
