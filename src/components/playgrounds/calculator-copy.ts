import { JSON_MEDIA } from '../../lib/playgrounds/calculator/contract.ts';
import type { CalculatorOperation } from '../../lib/playgrounds/calculator/contract.ts';

interface Example {
  label: string;
  body: string;
  media?: string;
}

type OperationCopy = { label: string; description: string; examples: readonly Example[] };

export const operations: Record<CalculatorOperation, OperationCopy> = {
  1: {
    label: 'Calculator 1 — Transformação numérica',
    description: 'Transforma um número de 0 a 10¹² e devolve o resultado arredondado a duas casas decimais.',
    examples: [
      { label: 'Transformação de um número positivo', body: '{"number": 12}' },
      { label: 'Zero', body: '{"number": 0}' },
      { label: 'Número negativo', body: '{"number": -7}' },
      { label: 'Campo obrigatório ausente', body: '{}' },
      { label: 'Número enviado como texto', body: '{"number": "12"}' },
    ],
  },
  2: {
    label: 'Calculator 2 — Inverso do desvio-padrão',
    description: 'Transforma de 2 a 256 números, admite intermediários complexos e devolve o inverso do desvio-padrão populacional. Com valores quase iguais, o resultado ou o status HTTP pode diferir do Python.',
    examples: [
      { label: 'Lista de números positivos', body: '{"numbers": [3, 7, 9]}' },
      { label: 'Lista com sinais mistos', body: '{"numbers": [-3, 0, 8]}' },
      { label: 'Lista de números negativos', body: '{"numbers": [-3, -7, -9]}' },
      { label: 'Desvio-padrão zero', body: '{"numbers": [4, 4, 4]}' },
      { label: 'Lista curta demais', body: '{"numbers": [7]}' },
    ],
  },
  3: {
    label: 'Calculator 3 — Variância e produto',
    description: 'Compara a variância populacional e o produto de 1 a 256 números. A API aceita a igualdade e rejeita variância inferior ao produto.',
    examples: [
      { label: 'Variância maior que o produto', body: '{"numbers": [-2, 4]}' },
      { label: 'Variância menor que o produto', body: '{"numbers": [2, 4]}' },
      { label: 'Variância e produto iguais', body: '{"numbers": [0]}' },
      { label: 'Item fora do tipo esperado', body: '{"numbers": [0, null]}' },
    ],
  },
};

export const transportExamples: readonly Example[] = [
  { label: 'JSON malformado', body: '{"valor":' },
  { label: 'Mídia incompatível', body: '{}', media: 'text/plain' },
  { label: 'Corpo vazio', body: '' },
];

export const statusLabels = {
  200: 'OK',
  400: 'Requisição inválida',
  413: 'Corpo acima do limite',
  415: 'Mídia incompatível',
  422: 'Dados inválidos',
  500: 'Erro interno',
} as const;

export const copy = {
  title: 'Calculator API Playground',
  intro: 'Explore as três operações da API Flask Calculator em uma simulação local dos contratos HTTP.',
  notice: 'Esta demonstração reproduz o comportamento de referência em TypeScript. Nenhuma requisição é enviada a um servidor Flask.',
  idle: 'Execute a operação para ver o status, os cabeçalhos e o JSON.',
  edited: 'Execute novamente para ver a resposta desta requisição.',
  reset: 'Requisição restaurada para o exemplo inicial.',
  copied: 'Resposta copiada.',
  copyFailed: 'A cópia automática está indisponível. O JSON está selecionado para cópia manual.',
  initFailed: 'A interação está indisponível. Para usar os controles, habilite o JavaScript e recarregue a página.',
  mimeHint: `Use ${JSON_MEDIA}, uma mídia application/*+json ou deixe o campo vazio para simular ausência de mídia.`,
  editorHint: 'Edite o corpo bruto da requisição. O limite é de 16 KiB (16.384 bytes UTF-8).',
  tooLarge: 'O corpo está acima do limite de 16 KiB.',
  statusPrefix: 'Resposta HTTP simulada',
};

export function calculatorLanguage(en: boolean) {
  if (!en) return { copy, operations, statusLabels, transportExamples };
  const label = (operation: CalculatorOperation, title: string, description: string, exampleTitles: string[]): OperationCopy => ({
    label: title,
    description,
    examples: operations[operation].examples.map((example, index) => ({ ...example, label: exampleTitles[index] })),
  });
  return {
    copy: {
      title: copy.title,
      intro: 'Explore the three Flask Calculator operations in a local simulation of the HTTP contracts.',
      notice: 'This TypeScript demo reproduces the tested reference behavior. Requests stay in the browser.',
      idle: 'Run the operation to see the status, headers, and JSON.',
      edited: 'Run again to see the response for this request.',
      reset: 'The initial request example was restored.',
      copied: 'Response copied.',
      copyFailed: 'Automatic copying is unavailable. The JSON is selected for manual copying.',
      initFailed: 'Interaction is unavailable. Enable JavaScript and reload the page to use the controls.',
      mimeHint: 'Use application/json, an application/*+json media type, or leave this blank to simulate a missing media type.',
      editorHint: 'Edit the raw request body. The limit is 16 KiB (16,384 UTF-8 bytes).',
      tooLarge: 'The request body exceeds 16 KiB.',
      statusPrefix: 'Simulated HTTP response',
    },
    operations: {
      1: label(1, 'Calculator 1 — Numeric transformation', 'Transforms a number between 0 and 10¹² and rounds the result to two decimal places.', ['Transform a positive number', 'Zero', 'Negative number', 'Missing required field', 'Number sent as text']),
      2: label(2, 'Calculator 2 — Reciprocal of standard deviation', 'Transforms 2 to 256 numbers, supports complex intermediates, and returns the reciprocal of the population standard deviation. With nearly equal values, the result or HTTP status may differ from Python.', ['Positive numbers', 'Mixed signs', 'Negative numbers', 'Zero standard deviation', 'List too short']),
      3: label(3, 'Calculator 3 — Variance and product', 'Compares population variance and the product of 1 to 256 numbers. The API accepts equality and rejects variance below the product.', ['Variance above the product', 'Variance below the product', 'Equal variance and product', 'Item with the wrong type']),
    },
    statusLabels: { 200: 'OK', 400: 'Bad request', 413: 'Body too large', 415: 'Unsupported media type', 422: 'Invalid data', 500: 'Internal error' },
    transportExamples: transportExamples.map((example, index) => ({
      ...example, label: ['Malformed JSON', 'Unsupported media type', 'Empty body'][index],
    })),
  };
}
