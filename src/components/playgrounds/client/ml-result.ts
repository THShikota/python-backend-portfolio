import { classAt } from '../../../lib/playgrounds/ml/classification.ts';
import { labText } from '../ml-copy.ts';

export function decisionCopy(score: number, threshold: number, en: boolean) {
  const l = labText(en);
  const locale = en ? 'en' : 'pt-BR';
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
  const exact = new Intl.NumberFormat(locale, { maximumSignificantDigits: 21 });
  const displayed = percent.format(score);
  const limit = percent.format(threshold);
  const positive = classAt(score, threshold) === 1;
  const outcome = positive ? l('Classe positiva simulada', 'Simulated positive class') : l('Classe negativa simulada', 'Simulated negative class');
  const explanation = score === threshold
    ? l('A estimativa é exatamente igual ao limiar, por isso a regra atribui a classe positiva.', 'The estimate exactly equals the threshold, so the rule assigns the positive class.')
    : positive
      ? l('A estimativa está acima do limiar, por isso a regra atribui a classe positiva.', 'The estimate exceeds the threshold, so the rule assigns the positive class.')
      : l('A estimativa está abaixo do limiar, por isso a regra atribui a classe negativa.', 'The estimate is below the threshold, so the rule assigns the negative class.');
  const detail = displayed === limit && score !== threshold
    ? l('Os percentuais arredondados coincidem. Em escala de 0 a 1, a estimativa é ', 'The rounded percentages match. On the 0–1 scale the estimate is ')
        + exact.format(score) + l(' e o limiar é ', ' and the threshold is ') + exact.format(threshold) + '.'
    : '';
  return { displayed, limit, outcome, explanation, detail, announcement: l(
    `Probabilidade estimada da classe positiva: ${displayed}. Resultado: ${outcome}.`,
    `Estimated probability of the positive class: ${displayed}. Result: ${outcome}.`,
  ) };
}

export function confusionSummary({ tn, fp, fn, tp }: { tn: number; fp: number; fn: number; tp: number }) {
  const correct = tn + tp;
  const incorrect = fp + fn;
  const total = correct + incorrect;
  return { correct, incorrect, total, correctRate: total ? correct / total : null, incorrectRate: total ? incorrect / total : null };
}
