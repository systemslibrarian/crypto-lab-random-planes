import { browserUint32Values } from './browserRandom';
import { JavaRandom } from './javaRandom';
import { Randu, randuSheetIndex } from './randu';

export type GeneratorKind = 'randu' | 'java' | 'browser';

export interface CloudData {
  positions: Float32Array;
  sheets: Int8Array;
  leadingBitOnes: number;
  sampleCount: number;
  sheetCounts: number[];
}

export function generateCloud(kind: GeneratorKind, pointCount: number, seed: bigint): CloudData {
  if (!Number.isInteger(pointCount) || pointCount < 400 || pointCount > 10000) {
    throw new Error('Point count must be a whole number from 400 to 10,000.');
  }
  const positions = new Float32Array(pointCount * 3);
  const sheets = new Int8Array(pointCount);
  sheets.fill(-1);
  const sheetCounts = Array.from({ length: 15 }, () => 0);
  const randu = kind === 'randu' ? new Randu(seed) : null;
  const java = kind === 'java' ? new JavaRandom(seed) : null;
  const browser = kind === 'browser' ? browserUint32Values(pointCount * 3) : null;
  let leadingBitOnes = 0;

  const nextValue = (index: number): bigint => {
    if (randu) return randu.next();
    if (java) return BigInt(java.nextInt() >>> 0);
    return BigInt(browser![index]);
  };

  for (let point = 0; point < pointCount; point += 1) {
    const triple: [bigint, bigint, bigint] = [0n, 0n, 0n];
    for (let axis = 0; axis < 3; axis += 1) {
      const index = point * 3 + axis;
      const value = nextValue(index);
      triple[axis] = value;
      const divisor = kind === 'randu' ? 2 ** 31 : 2 ** 32;
      const leading = kind === 'randu' ? 1n << 30n : 1n << 31n;
      if ((value & leading) !== 0n) leadingBitOnes += 1;
      positions[index] = Number(value) / divisor - 0.5;
    }
    if (kind === 'randu') {
      const sheet = randuSheetIndex(...triple);
      sheets[point] = sheet;
      sheetCounts[sheet + 5] += 1;
    }
  }

  return { positions, sheets, leadingBitOnes, sampleCount: pointCount * 3, sheetCounts };
}
