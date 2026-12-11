import { CalculatorError } from './contract.ts';
import { numericRange } from './validation.ts';

export function roundPython(value: number): number {
  const magnitude = Math.abs(value);
  if (!Number.isFinite(value) || magnitude >= 2 ** 46 || value === 0) return value;

  // Extract the exact binary64 significand and scale it to cents as a rational.
  const binary = new DataView(new ArrayBuffer(8));
  binary.setFloat64(0, magnitude);
  const bits = binary.getBigUint64(0);
  const exponent = Number(bits >> 52n);
  const fraction = bits & ((1n << 52n) - 1n);
  const significand = exponent === 0 ? fraction : (1n << 52n) + fraction;
  const divisor = 1n << BigInt(1075 - Math.max(1, exponent));
  const cents = significand * 100n;
  const whole = cents / divisor;
  const twiceRemainder = 2n * (cents % divisor);
  const rounded = twiceRemainder > divisor || (twiceRemainder === divisor && whole % 2n === 1n)
    ? whole + 1n
    : whole;
  // Below the cutoff all cent integers are exactly representable as binary64.
  const result = Number(rounded) / 100;
  return value < 0 ? -result : result;
}

export function roundNumPy(value: number): number {
  const scaled = Math.abs(value * 100);
  const lower = Math.floor(scaled);
  const fraction = scaled - lower;
  const rounded = fraction > 0.5 || (fraction === 0.5 && lower % 2 === 1) ? lower + 1 : lower;
  const result = rounded / 100;
  return value < 0 || Object.is(value, -0) ? -result : result;
}

// NumPy's contiguous reduction uses eight lanes for real values and four per
// component for complex values. Match both the lane and block boundaries.
function pairwiseSum(values: readonly number[], lanes: 4 | 8, start = 0, count = values.length): number {
  if (count > lanes * 16) {
    const half = Math.floor(count / (2 * lanes)) * lanes;
    return pairwiseSum(values, lanes, start, half) + pairwiseSum(values, lanes, start + half, count - half);
  }
  let sum = -0;
  let index = 0;
  if (count >= lanes) {
    const partials = values.slice(start, start + lanes);
    for (index = lanes; index + lanes <= count; index += lanes) {
      for (let lane = 0; lane < lanes; lane++) partials[lane] += values[start + index + lane];
    }
    const firstHalf = (partials[0] + partials[1]) + (partials[2] + partials[3]);
    sum = lanes === 4 ? firstHalf : firstHalf + ((partials[4] + partials[5]) + (partials[6] + partials[7]));
  }
  for (; index < count; index++) sum += values[start + index];
  return sum;
}

function finite(value: number, field: '/number' | '/numbers') {
  if (!Number.isFinite(value)) throw numericRange(field);
  return value;
}

export function transformNumber(number: number) {
  if (number < 0) {
    throw new CalculatorError('negative_number', 'O campo number deve ser maior ou igual a zero.', '/number');
  }
  const third = number / 3;
  const term = third / 4 + 7;
  const first = term ** 2 * 0.257;
  const second = (third ** 2.121 / 5) + 1;
  return roundPython(finite((first + second) + third, '/number'));
}

interface Complex {
  real: number;
  imaginary: number;
}

const phase = Math.PI * 0.95;
const phaseReal = Math.cos(phase);
const phaseImaginary = Math.sin(phase);

export function inverseDeviation(numbers: readonly number[]) {
  const transformed: Complex[] = numbers.map((number) => {
    const base = number * 11;
    const magnitude = Math.abs(base) ** 0.95;
    return base < 0
      ? { real: magnitude * phaseReal, imaginary: magnitude * phaseImaginary }
      : { real: magnitude, imaginary: 0 };
  });
  const hasComplex = numbers.some((number) => number < 0);
  const lanes = hasComplex ? 4 : 8;
  const sumReal = 0 + pairwiseSum(transformed.map(({ real }) => real), lanes);
  const sumImaginary = 0 + pairwiseSum(transformed.map(({ imaginary }) => imaginary), lanes);
  // For a real divisor, NumPy's complex division multiplies by its reciprocal.
  const meanReal = hasComplex ? sumReal * (1 / numbers.length) : sumReal / numbers.length;
  const meanImaginary = sumImaginary * (1 / numbers.length);
  const squared = transformed.map(({ real, imaginary }) => {
    const realDelta = real - meanReal;
    const imaginaryDelta = imaginary - meanImaginary;
    return realDelta * realDelta + imaginaryDelta * imaginaryDelta;
  });
  const deviation = finite(Math.sqrt((0 + pairwiseSum(squared, 8)) / numbers.length), '/numbers');
  const first = transformed[0];
  if (deviation === 0 || transformed.every(({ real, imaginary }) => real === first.real && imaginary === first.imaginary)) {
    throw new CalculatorError('zero_standard_deviation', 'O desvio padrão deve ser maior que zero.', '/numbers');
  }
  return finite(roundNumPy(finite(1 / deviation, '/numbers')), '/numbers');
}

export function varianceComparedToProduct(numbers: readonly number[]) {
  const mean = (0 + pairwiseSum(numbers, 8)) / numbers.length;
  const squared = numbers.map((number) => {
    const delta = number - mean;
    return delta * delta;
  });
  const variance = finite((0 + pairwiseSum(squared, 8)) / numbers.length, '/numbers');
  let product = 1;
  for (const number of numbers) product = finite(product * number, '/numbers');
  if (variance < product) {
    throw new CalculatorError('variance_below_product', 'Falha no processo: Variancia menor que Multiplicação');
  }
  return variance;
}
