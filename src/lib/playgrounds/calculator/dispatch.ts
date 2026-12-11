import { CalculatorError, JSON_MEDIA } from './contract.ts';
import type { CalculatorRequest, CalculatorResponse } from './contract.ts';
import { inverseDeviation, transformNumber, varianceComparedToProduct } from './numeric.ts';
import { readJsonObject, requireNumber, requireNumbers } from './validation.ts';

export function dispatchCalculator(request: CalculatorRequest): CalculatorResponse {
  try {
    const body = readJsonObject(request);
    const headers = { 'Content-Type': JSON_MEDIA } as const;
    switch (request.operation) {
      case 1:
        return { status: 200, headers, body: { data: { Calculator: 1, result: transformNumber(requireNumber(body)) } } };
      case 2:
        return { status: 200, headers, body: { data: { Calculator: 2, result: inverseDeviation(requireNumbers(body, 2)) } } };
      case 3:
        return { status: 200, headers, body: { data: { Calculator: 3, value: varianceComparedToProduct(requireNumbers(body, 1)), Success: true } } };
      default:
        throw new Error('Unknown calculator operation');
    }
  } catch (error) {
    return (error instanceof CalculatorError
      ? error
      : new CalculatorError('internal_error', 'Não foi possível concluir o cálculo.')).toResponse();
  }
}
