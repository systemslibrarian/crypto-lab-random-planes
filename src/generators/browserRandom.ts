/** Browser-provided uint32 values. No deterministic fallback is substituted. */
export function browserUint32Values(count: number): Uint32Array {
  if (!globalThis.crypto?.getRandomValues) throw new Error('This browser does not provide crypto.getRandomValues.');
  const result = new Uint32Array(count);
  // Web Crypto limits one call to 65,536 bytes: 16,384 uint32 values.
  for (let offset = 0; offset < count; offset += 16384) {
    globalThis.crypto.getRandomValues(result.subarray(offset, Math.min(offset + 16384, count)));
  }
  return result;
}
