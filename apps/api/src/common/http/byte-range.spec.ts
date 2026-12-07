import { parseByteRange } from './byte-range';

describe('uploaded media byte ranges', () => {
  it('supports normal, open-ended and suffix video requests', () => {
    expect(parseByteRange(undefined, 100)).toBeNull();
    expect(parseByteRange('bytes=10-19', 100)).toEqual({ start: 10, end: 19 });
    expect(parseByteRange('bytes=50-', 100)).toEqual({ start: 50, end: 99 });
    expect(parseByteRange('bytes=-25', 100)).toEqual({ start: 75, end: 99 });
    expect(parseByteRange('bytes=0-500', 100)).toEqual({ start: 0, end: 99 });
  });
  it.each(['bytes=100-', 'bytes=90-10', 'bytes=-0', 'bytes=-', 'bytes=0-9,20-29', 'items=1-2'])('rejects unsatisfiable or unsupported ranges: %s', value => {
    expect(parseByteRange(value, 100)).toBe(false);
  });
});
