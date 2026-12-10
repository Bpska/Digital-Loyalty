import { RedisThrottlerStorage } from './redis-throttler.storage';

describe('RedisThrottlerStorage', () => {
  it('increments under namespaced throttle key and returns active window', async () => {
    const evalMock = jest.fn().mockResolvedValue([2, 45_000, 0, 0]);
    const storage = new RedisThrottlerStorage({ eval: evalMock } as never);

    const record = await storage.increment('ip:1.2.3.4:id:test@example.com', 60_000, 5, 300_000, 'default');

    expect(evalMock).toHaveBeenCalledWith(
      expect.any(String),
      2,
      'app:v1:throttle:default:ip:1.2.3.4:id:test@example.com',
      'app:v1:throttle:default:ip:1.2.3.4:id:test@example.com:block',
      60_000,
      5,
      300_000,
    );
    expect(record).toEqual({
      totalHits: 2,
      timeToExpire: 45,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  });

  it('marks record blocked when Redis Lua reports lockout', async () => {
    const evalMock = jest.fn().mockResolvedValue([6, 0, 1, 300_000]);
    const storage = new RedisThrottlerStorage({ eval: evalMock } as never);

    const record = await storage.increment('ip:1.2.3.4', 60_000, 5, 300_000, 'default');

    expect(record.isBlocked).toBe(true);
    expect(record.timeToBlockExpire).toBe(300);
  });

  it('fails open when Redis is unreachable', async () => {
    const evalMock = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const storage = new RedisThrottlerStorage({ eval: evalMock } as never);

    const record = await storage.increment('ip:1.2.3.4', 60_000, 5, 300_000, 'default');

    expect(record).toEqual({
      totalHits: 1,
      timeToExpire: 60,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  });
});
