import { retryWithBackoff } from './retry-with-backoff';

describe('retryWithBackoff', () => {
  it('succeeds on retry after transient failures', async () => {
    let calls = 0;
    const result = await retryWithBackoff(
      async () => {
        calls++;
        if (calls < 3) throw new Error('transient');
        return 'ok';
      },
      { maxAttempts: 3, baseDelayMs: 5, maxDelayMs: 20, jitter: false },
    );
    expect(result).toBe('ok');
    expect(calls).toBe(3);
  });

  it('stops immediately when shouldRetry returns false', async () => {
    let calls = 0;
    await expect(
      retryWithBackoff(
        async () => {
          calls++;
          throw new Error('fatal');
        },
        { maxAttempts: 5, baseDelayMs: 5, shouldRetry: () => false },
      ),
    ).rejects.toThrow('fatal');
    expect(calls).toBe(1);
  });

  it('throws the last error once maxAttempts is exhausted', async () => {
    let calls = 0;
    await expect(
      retryWithBackoff(
        async () => {
          calls++;
          throw new Error(`fail-${calls}`);
        },
        { maxAttempts: 3, baseDelayMs: 2, jitter: false },
      ),
    ).rejects.toThrow('fail-3');
    expect(calls).toBe(3);
  });
});
