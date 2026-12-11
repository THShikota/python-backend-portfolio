export const MAX_TASK_BODY_BYTES = 16_384;

export class TaskInputError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;

  constructor(status: number, code: string, message: string, field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

const edgeSpace = /[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/u;
const isolatedSurrogate = /[\ud800-\udfff]/u;

function trimTitle(value: string) {
  let start = 0;
  let end = value.length;
  while (start < end && edgeSpace.test(value[start])) start++;
  while (end > start && edgeSpace.test(value[end - 1])) end--;
  return value.slice(start, end);
}

function jsonObject(bytes: Uint8Array): Record<string, unknown> {
  let text: string;
  let data: unknown;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    data = JSON.parse(text);
  } catch {
    throw new TaskInputError(400, 'invalid_json', 'O corpo deve conter JSON válido em UTF-8');
  }

  // After syntax validation, scan the original tokens, including overwritten values.
  // Strings are consumed as a whole, so punctuation and numbers inside them do not count.
  const tokens = /"(?:[^"\\]|\\[\s\S])*"|[{}\[\]]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let depth = 0;
  let overflow = false;
  for (const [token] of text.matchAll(tokens)) {
    if (token === '{' || token === '[') {
      depth++;
      if (depth > 128) throw new TaskInputError(422, 'invalid_body', 'O JSON excede a profundidade permitida');
    } else if (token === '}' || token === ']') {
      depth--;
    } else if (!token.startsWith('"') && !Number.isFinite(Number(token))) {
      overflow = true;
    }
  }
  if (overflow) throw new TaskInputError(422, 'invalid_number', 'O JSON contém um número fora do intervalo finito');
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new TaskInputError(422, 'invalid_body', 'O corpo deve ser um objeto JSON');
  }
  return data as Record<string, unknown>;
}

function compareCodePoints(left: string, right: string) {
  const a = Array.from(left);
  const b = Array.from(right);
  for (let index = 0; index < Math.min(a.length, b.length); index++) {
    const order = a[index].codePointAt(0)! - b[index].codePointAt(0)!;
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

function textField(data: Record<string, unknown>, field: 'title' | 'description', limit: number, fallback?: string) {
  if (!Object.hasOwn(data, field)) {
    if (fallback !== undefined) return fallback;
    throw new TaskInputError(422, 'missing_field', 'Campo obrigatório: ' + field, field);
  }
  const value = data[field];
  if (typeof value !== 'string') throw new TaskInputError(422, 'invalid_type', field + ' deve ser uma string', field);
  if (isolatedSurrogate.test(value)) throw new TaskInputError(422, 'invalid_unicode', field + ' contém Unicode inválido', field);
  const normalized = field === 'title' ? trimTitle(value) : value;
  if (field === 'title' && !normalized) throw new TaskInputError(422, 'empty_title', 'title deve conter texto', field);
  if (Array.from(normalized).length > limit) {
    throw new TaskInputError(422, 'too_long', field + ' excede ' + limit + ' pontos de código', field);
  }
  return normalized;
}

export function parseTask(bytes: Uint8Array, media: string | undefined, creating: boolean, declaredBytes?: number) {
  if (bytes.length > MAX_TASK_BODY_BYTES || (declaredBytes ?? 0) > MAX_TASK_BODY_BYTES) {
    throw new TaskInputError(413, 'body_too_large', 'O corpo excede 16384 bytes');
  }
  const type = media?.split(';', 1)[0].trim().toLowerCase() ?? '';
  if (type !== 'application/json' && !(type.startsWith('application/') && type.endsWith('+json'))) {
    throw new TaskInputError(415, 'unsupported_media_type', 'Use application/json ou application/*+json');
  }
  const data = jsonObject(bytes);
  const reserved = creating ? ['id', 'completed'] : ['id'];
  const known = creating ? ['title', 'description'] : ['title', 'description', 'completed'];
  for (const field of reserved) {
    if (Object.hasOwn(data, field)) throw new TaskInputError(422, 'field_not_allowed', 'Campo não permitido: ' + field, field);
  }
  const unknown = Object.keys(data).filter(key => !known.includes(key)).sort(compareCodePoints)[0];
  if (unknown !== undefined) {
    throw new TaskInputError(422, 'unknown_field', 'O corpo contém um campo desconhecido', isolatedSurrogate.test(unknown) ? undefined : unknown);
  }
  const title = textField(data, 'title', 120);
  const description = textField(data, 'description', 2_000, creating ? '' : undefined);
  if (creating) return { title, description, completed: false };
  if (!Object.hasOwn(data, 'completed')) throw new TaskInputError(422, 'missing_field', 'Campo obrigatório: completed', 'completed');
  if (typeof data.completed !== 'boolean') throw new TaskInputError(422, 'invalid_type', 'completed deve ser booleano', 'completed');
  return { title, description, completed: data.completed };
}
