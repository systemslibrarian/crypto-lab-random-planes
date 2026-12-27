import { describe, expect, it } from 'vitest';
import {
  parseRanduSeed,
  predictRanduFromOne,
  predictRanduFromTwo,
  RANDU_MODULUS,
  randuOutputs,
  randuSheetIndex,
} from './randu';

describe('RANDU published known-answer values', () => {
  it('seed 1 produces the eight independently supplied outputs', () => {
    expect(randuOutputs(1n, 8)).toEqual([
      65539n, 393225n, 1769499n, 7077969n,
      26542323n, 95552217n, 334432395n, 1146624417n,
    ]);
  });

  it('the first output is the value after the seed, not the seed itself', () => {
    expect(randuOutputs(1n, 1)).toEqual([65539n]);
  });
});

describe('RANDU recurrence identities', () => {
  it('the two-output identity predicts the independently generated third output', () => {
    const [first, second, third] = randuOutputs(1n, 3);
    expect(predictRanduFromTwo(first, second)).toBe(third);
  });

  it('the two-output identity holds across independently generated sequences', () => {
    for (const seed of [3n, 7n, 12345n, 99991n]) {
      const [first, second, third] = randuOutputs(seed, 3);
      expect(predictRanduFromTwo(first, second)).toBe(third);
    }
  });

  it('one exposed state predicts the next output without the two-output rule', () => {
    const [first, second] = randuOutputs(12345n, 2);
    expect(predictRanduFromOne(first)).toBe(second);
  });

  it('every triple has an integer sheet index from −5 to 9', () => {
    const values = randuOutputs(12345n, 300);
    for (let i = 0; i < values.length; i += 3) {
      const k = randuSheetIndex(values[i], values[i + 1], values[i + 2]);
      expect(Number.isInteger(k)).toBe(true);
      expect(k).toBeGreaterThanOrEqual(-5);
      expect(k).toBeLessThanOrEqual(9);
    }
  });

  it('65539 equals 2^16 + 3, the source of the identity', () => {
    expect(65539n).toBe((1n << 16n) + 3n);
    expect((6n * 65539n - 9n) % RANDU_MODULUS).toBe((65539n * 65539n) % RANDU_MODULUS);
  });
});

describe('strict RANDU seed parsing', () => {
  it.each(['', '   ', 'abc', '1.5'])('refuses blank or non-numeric seed %j', (seed) => {
    expect(() => parseRanduSeed(seed)).toThrow();
  });

  it.each(['0', '2', '-3', '2147483649'])('refuses invalid seed %s without repairing it', (seed) => {
    expect(() => parseRanduSeed(seed)).toThrow();
  });

  it('accepts an odd seed verbatim', () => {
    expect(parseRanduSeed(' 12345 ')).toBe(12345n);
  });
});
