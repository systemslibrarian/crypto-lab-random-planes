export const SHEET_NORMAL = [9, -6, 1] as const;
export const EDGE_ON_DIRECTION = [2, 3, 0] as const;
export const OPENING_DIRECTION = [0.9575, 0.2823, 0.0592] as const;
export const RANDU_SHEET_SPACING = 1 / Math.sqrt(118);

export function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

export function normalize(vector: readonly number[]): number[] {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length);
}

/** Angle between the viewing direction and the sheet plane: zero is edge-on. */
export function degreesFromSheetPlane(direction: readonly number[]): number {
  const sine = Math.min(1, Math.abs(dot(normalize(direction), normalize(SHEET_NORMAL))));
  return Math.asin(sine) * 180 / Math.PI;
}
