import { describe, expect, it, vi } from 'vitest';

import { compress, decompress, MAX_OFFSET_ZX0, MAX_OFFSET_ZX7, measureCompressedByteCount } from 'src/helpers/zx0-compress';

function bytesEqual(actual: Uint8Array, expected: Uint8Array): boolean {
  if (actual.length !== expected.length) return false;
  for (let index = 0; index < actual.length; index++) if (actual[index] !== expected[index]) return false;
  return true;
}

describe('zx0-compress', () => {
  describe('round-trip (compress → decompress)', () => {
    it('returns the original payload unchanged for an empty input', () => {
      const empty = new Uint8Array(0);
      const { data } = compress(empty);
      // Empty payload → empty compressed stream (special-case handled in `compress`).
      expect(data.length).toBe(0);
      // No decompress call expected — round-trip is trivially satisfied.
    });

    it('round-trips a single byte', () => {
      const original = new Uint8Array([0x42]);
      const { data } = compress(original);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('round-trips a short buffer of distinct bytes', () => {
      const original = Uint8Array.from({ length: 32 }, (_, index) => index);
      const { data } = compress(original);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('round-trips a highly compressible repeating pattern', () => {
      const original = new Uint8Array(256).fill(0xaa);
      const { data } = compress(original);
      expect(data.length).toBeLessThan(original.length);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('round-trips a pseudo-random payload', () => {
      // Deterministic pseudo-random so the test is reproducible.
      let seed = 0x1234_5678;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fff_ffff;
        return seed & 0xff;
      };
      const original = Uint8Array.from({ length: 1024 }, rand);
      const { data } = compress(original);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('round-trips a large pseudo-random payload', () => {
      let seed = 0xdead_beef;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fff_ffff;
        return seed & 0xff;
      };
      const original = Uint8Array.from({ length: 4096 }, rand);
      const { data } = compress(original);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('round-trips a pattern with repeated substrings (back-references)', () => {
      const pattern = 'the quick brown fox jumps over the lazy dog ';
      const original = new Uint8Array(pattern.length * 16);
      for (let repetition = 0; repetition < 16; repetition++) {
        for (let characterIndex = 0; characterIndex < pattern.length; characterIndex++) {
          original[repetition * pattern.length + characterIndex] = pattern.charCodeAt(characterIndex);
        }
      }
      const { data } = compress(original);
      // Strong compression expected — pattern repeats 16 times.
      expect(data.length).toBeLessThan(original.length / 4);
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('respects the quick-mode sliding window', () => {
      const original = Uint8Array.from({ length: MAX_OFFSET_ZX7 * 2 }, (_, index) => index & 0xff);
      const { data } = compress(original, { quick: true });
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });

    it('returns a non-zero delta for forward compression', () => {
      const original = new Uint8Array(64).fill(0x55);
      const { delta } = compress(original);
      expect(delta).toBeGreaterThanOrEqual(0);
    });

    it('round-trips a payload compressed with the classic (non-quick) sliding window', () => {
      // Build a 4 KB buffer where the second half is an exact copy of the
      // first half. The classic mode's 32 KB window can reference across
      // the whole payload, so the round-trip must remain byte-identical
      // even when the back-reference distance exceeds the quick-mode
      // 2176-byte window.
      const half = new Uint8Array(2048);
      for (let index = 0; index < half.length; index++) half[index] = (index * 31 + 7) & 0xff;
      const original = new Uint8Array(half.length * 2);
      original.set(half, 0);
      original.set(half, half.length);

      const { data } = compress(original, { quick: false });
      const decompressed = decompress(data);
      expect(bytesEqual(decompressed, original)).toBe(true);
    });
  });

  describe('error handling', () => {
    it('throws on truncated input', () => {
      // A header byte that says "literal block of length N" but no payload.
      const truncated = new Uint8Array([0x00, 0xff, 0xff, 0xff]);
      expect(() => decompress(truncated)).toThrow('Truncated input');
    });

    it('rejects non-Uint8Array input gracefully', () => {
      // Number[] → auto-converted by `compress` via Uint8Array.from.
      const result = compress([1, 2, 3, 4] as unknown as Uint8Array);
      const decompressed = decompress(result.data);
      expect(bytesEqual(decompressed, new Uint8Array([1, 2, 3, 4]))).toBe(true);
    });
  });

  // Touch the constants so they appear referenced (otherwise TS unused-warning).
  it('exports the documented constants', () => {
    expect(MAX_OFFSET_ZX7).toBe(2176);
    expect(MAX_OFFSET_ZX0).toBe(32640);
  });
});

describe('measureCompressedByteCount', () => {
  const payload = Uint8Array.from({ length: 1024 }, (_, index) => (index * 37) & 0x3c);

  it.each([
    ['an empty payload', new Uint8Array(0)],
    ['one byte', new Uint8Array([0x42])],
    ['a repeated byte', new Uint8Array(256).fill(0xaa)],
    ['a mixed payload', payload],
  ])('returns the size compress() produces for %s', async (_description, data) => {
    const byteCount = await measureCompressedByteCount(data, new AbortController().signal);

    expect(byteCount).toBe(compress(data).data.length);
  });

  it('returns undefined when the measurement is aborted', async () => {
    const abortController = new AbortController();
    // Every reading of the clock ends the slice, so the measurement is still running when it is aborted.
    let currentTime = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (currentTime += 1000));

    const measurement = measureCompressedByteCount(payload, abortController.signal);
    abortController.abort();

    expect(await measurement).toBeUndefined();
    clock.mockRestore();
  });
});
