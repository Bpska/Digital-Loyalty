import { CircuitBreaker, CircuitOpenError } from './circuit-breaker';

describe('CircuitBreaker', () => {
  it('opens after reaching failureThreshold and short-circuits subsequent calls', async () => {
    const breaker = new CircuitBreaker({
      name: 'test-ext',
      failureThreshold: 2,
      resetTimeoutMs: 5_000,
      callTimeoutMs: 1_000,
    });

    await expect(breaker.execute(async () => { throw new Error('boom-1'); })).rejects.toThrow('boom-1');
    expect(breaker.currentState).toBe('CLOSED');

    await expect(breaker.execute(async () => { throw new Error('boom-2'); })).rejects.toThrow('boom-2');
    expect(breaker.currentState).toBe('OPEN');

    let called = false;
    await expect(
      breaker.execute(async () => {
        called = true;
        return 'ok';
      }),
    ).rejects.toThrow(CircuitOpenError);
    expect(called).toBe(false);
  });

  it('transitions HALF_OPEN -> CLOSED on recovery after cooldown', async () => {
    const breaker = new CircuitBreaker({
      name: 'recover-ext',
      failureThreshold: 1,
      resetTimeoutMs: 120,
      callTimeoutMs: 1_000,
    });

    await expect(breaker.execute(async () => { throw new Error('down'); })).rejects.toThrow('down');
    expect(breaker.currentState).toBe('OPEN');

    await new Promise((r) => setTimeout(r, 140));
    expect(breaker.currentState).toBe('HALF_OPEN');

    const res = await breaker.execute(async () => 'recovered');
    expect(res).toBe('recovered');
    expect(breaker.currentState).toBe('CLOSED');
  });

  it('invokes fallback when circuit is OPEN', async () => {
    const breaker = new CircuitBreaker({ name: 'fallback-ext', failureThreshold: 1, resetTimeoutMs: 5_000 });
    await breaker.execute(async () => { throw new Error('fail'); }, () => 'fallback-1');
    const second = await breaker.execute(async () => 'live', () => 'fallback-2');
    expect(second).toBe('fallback-2');
  });
});
