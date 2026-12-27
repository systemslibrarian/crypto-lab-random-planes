import { describe, expect, it } from 'vitest';
import { generateCloud } from './cloud';

const EXPECTED_SHEET_COUNTS = [51, 147, 251, 338, 401, 478, 572, 548, 564, 508, 415, 342, 224, 122, 39];

describe('non-overlapping 3D point clouds', () => {
  it('RANDU seed 12345 gives the exact independently supplied per-sheet counts', () => {
    const cloud = generateCloud('randu', 5000, 12345n);
    expect(cloud.sheetCounts).toEqual(EXPECTED_SHEET_COUNTS);
    expect(cloud.sheetCounts.reduce((sum, count) => sum + count, 0)).toBe(5000);
    expect(new Set(cloud.sheets).size).toBe(15);
  });

  it('maps each generator directly into a centred unit cube', () => {
    for (const kind of ['randu', 'java', 'browser'] as const) {
      const cloud = generateCloud(kind, 400, kind === 'randu' ? 43n : 42n);
      expect(cloud.positions.length).toBe(1200);
      expect(Math.min(...cloud.positions)).toBeGreaterThanOrEqual(-0.5);
      expect(Math.max(...cloud.positions)).toBeLessThan(0.5);
      expect(cloud.sampleCount).toBe(1200);
    }
  });

  it('RANDU leading-bit accounting uses bit 30, not the always-odd last bit', () => {
    const cloud = generateCloud('randu', 5000, 12345n);
    expect(cloud.leadingBitOnes).toBeGreaterThan(7000);
    expect(cloud.leadingBitOnes).toBeLessThan(8000);
  });

  it('Java and browser clouds do not receive fabricated RANDU sheet labels', () => {
    for (const kind of ['java', 'browser'] as const) {
      const cloud = generateCloud(kind, 400, 42n);
      expect([...cloud.sheets].every((sheet) => sheet === -1)).toBe(true);
      expect(cloud.sheetCounts.every((count) => count === 0)).toBe(true);
    }
  });

  it('rejects out-of-range point counts', () => {
    expect(() => generateCloud('randu', 399, 1n)).toThrow(/400/);
    expect(() => generateCloud('randu', 10001, 1n)).toThrow(/10,000/);
  });
});
