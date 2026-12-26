import { HttpStatus } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { EmailOtpService } from './email-otp.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('EmailOtpService', () => {
  const config = {
    EMAIL_OTP_ENABLED: 'true', EMAIL_OTP_SECRET: 'test-only-signing-secret-for-email-otp',
    EMAIL_OTP_DAILY_LIMIT: 100, EMAIL_SMTP_HOST: 'smtp.test.invalid', EMAIL_SMTP_PORT: 465,
    EMAIL_FROM: 'HeyLane <login@test.invalid>',
  } as const;

  function setup() {
    const create = jest.fn();
    const updateMany = jest.fn(async () => ({ count: 1 }));
    const findUnique = jest.fn();
    const transactions = { otpChallenge: { create, updateMany, findUnique } };
    const prisma = { ...transactions, user: { findUnique: jest.fn() }, $transaction: jest.fn((fn) => fn(transactions)) };
    const jobs = { registerHandler: jest.fn(), enqueue: jest.fn(async (_type: string, _data: object) => true) };
    const cache = { eval: jest.fn(async () => 1) };
    const quota = { eval: jest.fn(async (_script: string, ..._args: Array<string | number>) => 1), zrem: jest.fn(async () => 1) };
    const settings = { get: jest.fn((key: keyof typeof config) => config[key]), getOrThrow: jest.fn((key: keyof typeof config) => config[key]) };
    const sendMail = jest.fn(async (_message: unknown) => ({}));
    jest.mocked(createTransport).mockReturnValue({ sendMail } as never);
    const service = new EmailOtpService(prisma as never, settings as never, jobs as never, cache as never, quota as never);
    service.onModuleInit();
    return { service, prisma, jobs, cache, quota, create, findUnique, updateMany, sendMail, transactions };
  }

  it('queues only a challenge ID and delivers a code that matches the stored digest', async () => {
    const test = setup();
    const challenge = await test.service.request('Guest@Test.invalid', 'register', 'test-ip');
    expect(test.jobs.enqueue).toHaveBeenCalledWith('email.otp', { challengeId: challenge.challengeId });
    expect(test.updateMany).not.toHaveBeenCalled();
    const { data } = test.create.mock.calls[0]![0];
    expect(data.codeHash).toMatch(/^[a-f0-9]{64}$/);
    test.findUnique.mockResolvedValue({ ...data, consumedAt: null, attempts: 0 });
    const deliver = test.jobs.registerHandler.mock.calls[0]![1];
    await deliver({ challengeId: challenge.challengeId });
    expect(test.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ destination: 'guest@test.invalid', purpose: 'EMAIL_REGISTER', consumedAt: null }),
    }));
    const message = test.sendMail.mock.calls[0]![0] as { text: string; to: string };
    expect(message.to).toBe('guest@test.invalid');
    const code = message.text.match(/\b\d{6}\b/)![0];
    await expect(test.service.check(challenge.challengeId, code)).resolves.toMatchObject({ id: challenge.challengeId });
    await expect(test.service.registration('other@test.invalid', challenge.challengeId, code)).rejects.toThrow('Invalid or expired');
    await expect(test.service.check(challenge.challengeId, code === '000000' ? '999999' : '000000')).rejects.toThrow('Invalid or expired');
    expect(test.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: { attempts: { increment: 1 } } }));
  });

  it('responds without a delivery for unknown, unverified, and staff email sign-in', async () => {
    const test = setup();
    test.prisma.user.findUnique.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ isActive: true, emailVerifiedAt: null, platformRole: 'NONE', memberships: [] })
      .mockResolvedValueOnce({ isActive: true, emailVerifiedAt: new Date(), platformRole: 'NONE', memberships: [{ role: 'STAFF' }] });
    for (const email of ['unknown@test.invalid', 'unverified@test.invalid', 'staff@test.invalid']) {
      await expect(test.service.request(email, 'login', 'test-ip')).resolves.toEqual({
        challengeId: expect.any(String), expiresInSeconds: 600, resendAfterSeconds: 60,
      });
    }
    expect(test.jobs.enqueue).toHaveBeenCalledTimes(3);
    expect(test.create).not.toHaveBeenCalled();
    const deliver = test.jobs.registerHandler.mock.calls[0]![1];
    await deliver(test.jobs.enqueue.mock.calls[0]![1]);
    expect(test.sendMail).not.toHaveBeenCalled();
  });

  it('binds a passwordless code to a verified owner', async () => {
    const test = setup();
    test.prisma.user.findUnique.mockResolvedValue({ id: 'owner-id', isActive: true, emailVerifiedAt: new Date(), platformRole: 'NONE', memberships: [{ role: 'OWNER' }] });
    await test.service.request('owner@test.invalid', 'login', 'test-ip');
    expect(test.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId: 'owner-id', purpose: 'EMAIL_LOGIN' }) });
  });

  it('allows an active owner with an older staff membership and keeps staff-only accounts excluded', () => {
    const { service } = setup();
    expect(service.eligible({ platformRole: 'NONE', memberships: [{ role: 'STAFF' }, { role: 'OWNER' }] })).toBe(true);
    expect(service.eligible({ platformRole: 'NONE', memberships: [{ role: 'STAFF' }] })).toBe(false);
  });

  it.each([
    { expiresAt: new Date(0), attempts: 0, consumedAt: null },
    { expiresAt: new Date(Date.now() + 60_000), attempts: 5, consumedAt: null },
    { expiresAt: new Date(Date.now() + 60_000), attempts: 0, consumedAt: new Date() },
  ])('rejects expired, exhausted, and replaced codes', async (state) => {
    const test = setup();
    test.findUnique.mockResolvedValue({ purpose: 'EMAIL_VERIFY', ...state });
    await expect(test.service.check('challenge-id', '000000')).rejects.toThrow('Invalid or expired');
    expect(test.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a replay when a concurrent request already consumed the challenge', async () => {
    const test = setup();
    test.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(test.service.consume(test.transactions as never, { id: 'challenge-id' } as never)).rejects.toThrow('Invalid or expired');
  });

  it('takes no send capacity when a request is throttled or the provider quota is exhausted', async () => {
    const test = setup();
    test.cache.eval.mockResolvedValueOnce(0);
    await expect(test.service.request('guest@test.invalid', 'register', 'test-ip')).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
    test.quota.eval.mockResolvedValueOnce(0);
    await expect(test.service.request('guest@test.invalid', 'register', 'test-ip')).rejects.toMatchObject({ status: HttpStatus.SERVICE_UNAVAILABLE });
    expect(test.jobs.enqueue).not.toHaveBeenCalled();
  });

  it('returns unavailable when enqueue fails and cancels only the new code', async () => {
    const test = setup();
    test.jobs.enqueue.mockResolvedValueOnce(false);
    await expect(test.service.request('guest@test.invalid', 'register', 'test-ip'))
      .rejects.toMatchObject({ status: HttpStatus.SERVICE_UNAVAILABLE });
    const id = test.create.mock.calls[0]![0].data.id;
    expect(test.updateMany).toHaveBeenCalledTimes(1);
    expect(test.updateMany).toHaveBeenCalledWith({ where: { id, consumedAt: null }, data: { consumedAt: expect.any(Date) } });
    expect(test.quota.eval).toHaveBeenLastCalledWith(expect.stringContaining('ZREM'), 2, expect.any(String), expect.any(String), id);
  });

  it('retries a temporary rejection using the same quota reservation', async () => {
    const test = setup();
    const challenge = await test.service.request('guest@test.invalid', 'register', 'test-ip');
    test.findUnique.mockResolvedValue({ ...test.create.mock.calls[0]![0].data, consumedAt: null });
    const deliver = test.jobs.registerHandler.mock.calls[0]![1];
    const error = Object.assign(new Error('temporary rejection'), { responseCode: 451 });
    test.sendMail.mockRejectedValueOnce(error).mockRejectedValueOnce(error);
    await expect(deliver({ challengeId: challenge.challengeId }, false)).rejects.toThrow('temporarily rejected');
    expect(test.quota.zrem).not.toHaveBeenCalled();
    await expect(deliver({ challengeId: challenge.challengeId }, true)).rejects.toMatchObject({ name: 'UnrecoverableError' });
    expect(test.quota.eval.mock.calls.filter(([script]) => String(script).includes('ZADD'))).toHaveLength(1);
    expect(test.quota.zrem).toHaveBeenCalledWith(expect.any(String), challenge.challengeId);
  });

  it('reports SMTP failure without echoing a code, address or provider error', async () => {
    const test = setup();
    const challenge = await test.service.request('guest@test.invalid', 'register', 'test-ip');
    test.findUnique.mockResolvedValue({ ...test.create.mock.calls[0]![0].data, consumedAt: null, attempts: 0 });
    test.sendMail.mockRejectedValueOnce(new Error('Provider details with recipient address'));
    const deliver = test.jobs.registerHandler.mock.calls[0]![1];
    await expect(deliver({ challengeId: challenge.challengeId })).rejects.toThrow(/^Email OTP delivery failed at the SMTP provider$/);
  });
});
