export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  resetTimeoutMs?: number;
  callTimeoutMs?: number;
}

export class CircuitOpenError extends Error {
  constructor(public readonly circuitName: string) {
    super(`Circuit breaker "${circuitName}" is OPEN`);
    this.name = 'CircuitOpenError';
  }
}

/**
 * Lightweight stateless-friendly circuit breaker (CLOSED -> OPEN -> HALF_OPEN)
 * protecting external dependencies (S3, webhooks, payment gateways, SMTP) from cascading failures.
 */
export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failures = 0;
  private nextAttemptAt = 0;
  private halfOpenProbeInFlight = false;

  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private readonly callTimeoutMs: number;

  constructor(private readonly options: CircuitBreakerOptions) {
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 5);
    this.resetTimeoutMs = Math.max(100, options.resetTimeoutMs ?? 15_000);
    this.callTimeoutMs = Math.max(0, options.callTimeoutMs ?? 10_000);
  }

  get currentState(): CircuitState {
    if (this.state === 'OPEN' && Date.now() >= this.nextAttemptAt) {
      return 'HALF_OPEN';
    }
    return this.state;
  }

  async execute<T>(operation: () => Promise<T>, fallback?: (error: unknown) => Promise<T> | T): Promise<T> {
    const now = Date.now();
    if (this.state === 'OPEN') {
      if (now < this.nextAttemptAt) {
        const err = new CircuitOpenError(this.options.name);
        if (fallback) return await fallback(err);
        throw err;
      }
      if (this.halfOpenProbeInFlight) {
        const err = new CircuitOpenError(this.options.name);
        if (fallback) return await fallback(err);
        throw err;
      }
      this.state = 'HALF_OPEN';
      this.halfOpenProbeInFlight = true;
    }

    try {
      const result = this.callTimeoutMs > 0 ? await this.withTimeout(operation(), this.callTimeoutMs) : await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      if (fallback) return await fallback(error);
      throw error;
    } finally {
      this.halfOpenProbeInFlight = false;
    }
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure(): void {
    this.failures += 1;
    if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttemptAt = Date.now() + this.resetTimeoutMs;
    }
  }

  private withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Circuit "${this.options.name}" call timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      timer.unref?.();
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        },
      );
    });
  }
}
