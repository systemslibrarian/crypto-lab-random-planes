export const RANDU_MODULUS = 1n << 31n;
export const RANDU_MULTIPLIER = 65539n;
export const RANDU_IDENTITY_SECOND = 6n;
export const RANDU_IDENTITY_FIRST = 9n;
export const RANDU_MAX_SEED = RANDU_MODULUS - 1n;

export function parseRanduSeed(text: string): bigint {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Enter an odd whole-number seed.');
  if (!/^[+-]?\d+$/.test(trimmed)) throw new Error('The RANDU seed must be a whole number, not text or a decimal.');
  const seed = BigInt(trimmed);
  if (seed === 0n) throw new Error('Zero is not a valid RANDU seed. Choose a positive odd number.');
  if (seed < 0n || seed > RANDU_MAX_SEED) throw new Error('Choose a RANDU seed from 1 to 2147483647.');
  if (seed % 2n === 0n) throw new Error('RANDU needs an odd seed. Even seeds are refused, not changed.');
  return seed;
}

export class Randu {
  private state: bigint;

  constructor(seed: bigint) {
    if (seed <= 0n || seed > RANDU_MAX_SEED || seed % 2n === 0n) {
      throw new Error('RANDU seed must be a positive odd 31-bit integer.');
    }
    this.state = seed;
  }

  next(): bigint {
    this.state = (RANDU_MULTIPLIER * this.state) % RANDU_MODULUS;
    return this.state;
  }
}

export function randuOutputs(seed: bigint, count: number): bigint[] {
  const generator = new Randu(seed);
  return Array.from({ length: count }, () => generator.next());
}

/** The two-output identity that makes the 15 sheets. */
export function predictRanduFromTwo(first: bigint, second: bigint): bigint {
  const value = RANDU_IDENTITY_SECOND * second - RANDU_IDENTITY_FIRST * first;
  return ((value % RANDU_MODULUS) + RANDU_MODULUS) % RANDU_MODULUS;
}

/** RANDU also exposes its whole state, so one output is already enough. */
export function predictRanduFromOne(output: bigint): bigint {
  return (RANDU_MULTIPLIER * output) % RANDU_MODULUS;
}

/** k = 9x - 6y + z for normalized (x,y,z); computed here in exact integers. */
export function randuSheetIndex(first: bigint, second: bigint, third: bigint): number {
  const numerator = 9n * first - 6n * second + third;
  if (numerator % RANDU_MODULUS !== 0n) throw new Error('This triple does not satisfy RANDU’s sheet identity.');
  const k = numerator / RANDU_MODULUS;
  if (k < -5n || k > 9n) throw new Error('RANDU sheet index is outside the proven −5…9 range.');
  return Number(k);
}
