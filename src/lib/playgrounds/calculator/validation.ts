import { CalculatorError, JSON_MEDIA, MAX_BODY_BYTES } from './contract.ts';
import type { CalculatorRequest } from './contract.ts';

export const MAX_JSON_DEPTH = 512;
const MAX_ITEMS = 256;
const MAX_MAGNITUDE = 1e12;
type JsonObject = Record<string, unknown>;

function checkDepth(text: string) {
  // Only valid JSON reaches this scan. Ignore structural characters inside strings.
  let depth = 0;
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted && character === '\\') {
      index++;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (!quoted) {
      if (character === '{' || character === '[') depth++;
      if (character === '}' || character === ']') depth--;
      if (depth > MAX_JSON_DEPTH) {
        throw new CalculatorError('invalid_body', 'O corpo excede o limite de profundidade do parser JSON.');
      }
    }
  }
}

export function readJsonObject({ body, media, declaredBodyBytes }: CalculatorRequest): JsonObject {
  if (body.length > MAX_BODY_BYTES || (declaredBodyBytes ?? 0) > MAX_BODY_BYTES) {
    throw new CalculatorError('payload_too_large', `O corpo deve ter no máximo ${MAX_BODY_BYTES} bytes.`);
  }
  const invalidJson = () => new CalculatorError('invalid_json', 'Envie um corpo JSON válido.');
  if (body.length === 0) throw invalidJson();

  const mime = media?.split(';', 1)[0].trim().toLowerCase() ?? '';
  if (mime !== JSON_MEDIA && !(mime.startsWith('application/') && mime.endsWith('+json'))) {
    throw new CalculatorError('unsupported_media_type', 'Use application/json ou application/*+json.');
  }

  let text: string;
  let value: unknown;
  try {
    // Preserve a leading BOM so JSON.parse rejects it just as json.loads does.
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(body);
    value = JSON.parse(text);
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) throw invalidJson();
    throw error;
  }
  checkDepth(text);
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new CalculatorError('invalid_body', 'O corpo deve ser um objeto JSON.');
  }
  return value as JsonObject;
}

function required(body: JsonObject, key: 'number' | 'numbers') {
  if (!Object.hasOwn(body, key)) {
    throw new CalculatorError('missing_field', 'body mal formatado!', `/${key}`);
  }
  return body[key];
}

export function numericRange(field: string) {
  return new CalculatorError('numeric_range', 'A entrada ou o cálculo excede a faixa numérica permitida.', field);
}

function validateNumber(value: unknown, field: string) {
  if (typeof value !== 'number') {
    throw new CalculatorError('invalid_type', 'Informe um número JSON.', field);
  }
  if (!Number.isFinite(value) || Math.abs(value) > MAX_MAGNITUDE) throw numericRange(field);
  return value;
}

export function requireNumber(body: JsonObject) {
  return validateNumber(required(body, 'number'), '/number');
}

export function requireNumbers(body: JsonObject, minimum: 1 | 2) {
  const values = required(body, 'numbers');
  if (!Array.isArray(values)) {
    throw new CalculatorError('invalid_type', 'Informe uma lista de números JSON.', '/numbers');
  }
  if (values.length < minimum || values.length > MAX_ITEMS) {
    throw new CalculatorError('invalid_length', `A lista deve ter entre ${minimum} e ${MAX_ITEMS} itens.`, '/numbers');
  }
  return values.map((value, index) => validateNumber(value, `/numbers/${index}`));
}
