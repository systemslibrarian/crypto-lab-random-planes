export const JAVA_MODULUS = 1n << 48n;
export const JAVA_MASK = JAVA_MODULUS - 1n;
export const JAVA_MULTIPLIER = 0x5DEECE66Dn;
export const JAVA_INCREMENT = 0xBn;
export const JAVA_SHEET_NORMAL = [43587, 36586, 15843] as const;
export const JAVA_SHEET_SPACING = 1 / Math.hypot(...JAVA_SHEET_NORMAL);

export function javaStep(state: bigint): bigint {
  return (state * JAVA_MULTIPLIER + JAVA_INCREMENT) & JAVA_MASK;
}

export function signed32(bits: bigint): number {
  const value = Number(bits & 0xFFFFFFFFn);
  return value >= 2 ** 31 ? value - 2 ** 32 : value;
}

export function assertInt32(value: number, label: string): void {
  if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) {
    throw new Error(`${label} must be a signed 32-bit whole number.`);
  }
}

export class JavaRandom {
  private state: bigint;

  constructor(seed: bigint) {
    this.state = (seed ^ JAVA_MULTIPLIER) & JAVA_MASK;
  }

  next(bits: number): bigint {
    if (!Number.isInteger(bits) || bits < 1 || bits > 32) throw new RangeError('next(bits) requires 1–32 bits.');
    this.state = javaStep(this.state);
    return this.state >> BigInt(48 - bits);
  }

  nextInt(): number {
    return signed32(this.next(32));
  }
}

export interface JavaCandidate {
  stateAfterFirst: bigint;
  stateAfterSecond: bigint;
  predictedThird: number;
}

/** Try all 65,536 hidden low halves; never stop after the first match. */
export function recoverJavaCandidates(first: number, second: number): JavaCandidate[] {
  assertInt32(first, 'The first output');
  assertInt32(second, 'The second output');
  const high = BigInt(first >>> 0) << 16n;
  const candidates: JavaCandidate[] = [];
  for (let low = 0; low < 65536; low += 1) {
    const stateAfterFirst = high | BigInt(low);
    const stateAfterSecond = javaStep(stateAfterFirst);
    if (signed32(stateAfterSecond >> 16n) !== second) continue;
    const stateAfterThird = javaStep(stateAfterSecond);
    candidates.push({
      stateAfterFirst,
      stateAfterSecond,
      predictedThird: signed32(stateAfterThird >> 16n),
    });
  }
  return candidates;
}

export function javaOutputs(seed: bigint, count: number): number[] {
  const generator = new JavaRandom(seed);
  return Array.from({ length: count }, () => generator.nextInt());
}
