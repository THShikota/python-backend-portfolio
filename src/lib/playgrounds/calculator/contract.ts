export const MAX_BODY_BYTES = 16_384;
export const JSON_MEDIA = 'application/json';
export const CALCULATOR_CONTRACT = 'flask-calculator-5.2.1.B';

export type CalculatorOperation = 1 | 2 | 3;

export interface CalculatorRequest {
  operation: CalculatorOperation;
  media?: string;
  body: Uint8Array;
  declaredBodyBytes?: number;
}

type CalculatorSuccess = {
  data: { Calculator: 1 | 2; result: number } | { Calculator: 3; value: number; Success: true };
};

const errorKinds = {
  invalid_json: [400, 'BadRequest'],
  variance_below_product: [400, 'BadRequest'],
  payload_too_large: [413, 'PayloadTooLarge'],
  unsupported_media_type: [415, 'UnsupportedMediaType'],
  invalid_body: [422, 'UnprocessableEntity'],
  missing_field: [422, 'UnprocessableEntity'],
  invalid_type: [422, 'UnprocessableEntity'],
  invalid_length: [422, 'UnprocessableEntity'],
  negative_number: [422, 'UnprocessableEntity'],
  numeric_range: [422, 'UnprocessableEntity'],
  zero_standard_deviation: [422, 'UnprocessableEntity'],
  internal_error: [500, 'Server Error'],
} as const;

type ErrorCode = keyof typeof errorKinds;
type ErrorStatus = (typeof errorKinds)[ErrorCode][0];
type ErrorTitle = (typeof errorKinds)[ErrorCode][1];

type CalculatorFailure = {
  errors: [{ title: ErrorTitle; detail: string; code: ErrorCode; field?: string }];
};

export type CalculatorResponse = { headers: { 'Content-Type': typeof JSON_MEDIA } } & (
  | { status: 200; body: CalculatorSuccess }
  | { status: ErrorStatus; body: CalculatorFailure }
);

export class CalculatorError extends Error {
  readonly code: ErrorCode;
  readonly field?: string;

  constructor(code: ErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }

  toResponse(): CalculatorResponse {
    const [status, title] = errorKinds[this.code];
    const error = { title, detail: this.message, code: this.code };
    return {
      status,
      headers: { 'Content-Type': JSON_MEDIA },
      body: { errors: [this.field === undefined ? error : { ...error, field: this.field }] },
    };
  }
}
