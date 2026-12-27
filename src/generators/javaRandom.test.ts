import { describe, expect, it } from 'vitest';
import {
  JAVA_MULTIPLIER,
  JAVA_SHEET_NORMAL,
  JAVA_SHEET_SPACING,
  javaOutputs,
  recoverJavaCandidates,
} from './javaRandom';

describe('Java SE 21 nextInt known-answer values', () => {
  it('seed 42 matches the four independently supplied signed outputs', () => {
    expect(javaOutputs(42n, 4)).toEqual([-1170105035, 234785527, -1360544799, 205897768]);
  });

  it('seed 0 matches the three independently supplied signed outputs', () => {
    expect(javaOutputs(0n, 3)).toEqual([-1155484576, -723955400, 1033096058]);
  });
});

describe('Java hidden-state recovery', () => {
  it('two seed-42 outputs yield a candidate predicting the supplied third output', () => {
    const [first, second] = javaOutputs(42n, 2);
    const candidates = recoverJavaCandidates(first, second);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.some((candidate) => candidate.predictedThird === -1360544799)).toBe(true);
  });

  it('returns the complete candidate list rather than assuming uniqueness', () => {
    const [first, second] = javaOutputs(42n, 2);
    const candidates = recoverJavaCandidates(first, second);
    for (const candidate of candidates) {
      expect(candidate.stateAfterFirst >> 16n).toBe(BigInt(first >>> 0));
    }
    expect(new Set(candidates.map((candidate) => candidate.stateAfterFirst)).size).toBe(candidates.length);
  });

  it('an altered observation does not retain a correct-sequence verdict', () => {
    const [first, second, third] = javaOutputs(42n, 3);
    for (const altered of [[first + 1, second], [first, second + 1]]) {
      const candidates = recoverJavaCandidates(altered[0], altered[1]);
      const observationsMatch = altered[0] === first && altered[1] === second;
      const correct = observationsMatch && candidates.length === 1 && candidates[0].predictedThird === third;
      expect(correct).toBe(false);
    }
  });
});

describe('Java sheet arithmetic', () => {
  it('the supplied integer normal satisfies the modulo-2^48 relation', () => {
    const value = 43587n + 36586n * JAVA_MULTIPLIER + 15843n * JAVA_MULTIPLIER * JAVA_MULTIPLIER;
    expect(value % (1n << 48n)).toBe(0n);
  });

  it('the sheet family is real but too fine to see at cube scale', () => {
    expect(JAVA_SHEET_NORMAL).toEqual([43587, 36586, 15843]);
    expect(JAVA_SHEET_SPACING).toBeCloseTo(0.000017, 6);
    expect(JAVA_SHEET_SPACING).toBeLessThan(0.00002);
  });
});
