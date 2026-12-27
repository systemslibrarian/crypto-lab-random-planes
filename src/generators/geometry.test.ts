import { describe, expect, it } from 'vitest';
import {
  degreesFromSheetPlane,
  dot,
  EDGE_ON_DIRECTION,
  OPENING_DIRECTION,
  RANDU_SHEET_SPACING,
  SHEET_NORMAL,
} from './geometry';

describe('orthographic sheet geometry', () => {
  it('the edge-on direction is perpendicular to the sheet normal', () => {
    expect(dot(EDGE_ON_DIRECTION, SHEET_NORMAL)).toBe(0);
    expect(degreesFromSheetPlane(EDGE_ON_DIRECTION)).toBe(0);
  });

  it('the opening view is forty degrees away and sheets have the supplied spacing', () => {
    expect(degreesFromSheetPlane(OPENING_DIRECTION)).toBeCloseTo(40, 0);
    expect(RANDU_SHEET_SPACING).toBeCloseTo(0.0921, 4);
  });
});
