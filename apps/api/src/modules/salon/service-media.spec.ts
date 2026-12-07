import 'reflect-metadata';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { decodeServiceMedia, validateServiceMedia } from './service-media';
import { SalonService } from './salon.service';
import { SalonController } from './salon.controller';
import { CreateSalonServiceDto } from './salon.dto';
import { IS_PUBLIC_ROUTE } from '../../common/auth/public.decorator';

jest.mock('node:fs/promises', () => ({ access: jest.fn().mockResolvedValue(undefined), mkdir: jest.fn().mockResolvedValue(undefined), writeFile: jest.fn().mockResolvedValue(undefined) }));

const photo = { url: '/uploads/salon-services/business-a/1234-abcd.png', kind: 'IMAGE' as const, name: 'Haircut.png' };
const video = { url: '/uploads/salon-services/business-a/1234-abcd.mp4', kind: 'VIDEO' as const, name: 'Styling.mp4' };
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jhV0AAAAASUVORK5CYII=';

describe('salon service media', () => {
  beforeEach(() => jest.clearAllMocks());
  it('accepts supported file signatures and refuses spoofed or oversized media', () => {
    expect(decodeServiceMedia(png)).toMatchObject({ kind: 'IMAGE', extension: 'png' });
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom')]);
    expect(decodeServiceMedia(`data:video/mp4;base64,${mp4.toString('base64')}`)).toMatchObject({ kind: 'VIDEO', extension: 'mp4' });
    expect(() => decodeServiceMedia('data:image/png;base64,SGVsbG8=')).toThrow('contents');
    expect(() => decodeServiceMedia('data:image/svg+xml;base64,SGVsbG8=')).toThrow('Choose');
    expect(() => decodeServiceMedia(`data:image/png;base64,${Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64')}`)).toThrow('5 MB');
  });
  it('requires media to belong to the current business and match its type', () => {
    expect(validateServiceMedia([photo, video], 'business-a')).toEqual([photo, video]);
    expect(() => validateServiceMedia([photo], 'business-b')).toThrow('this business');
    expect(() => validateServiceMedia([{ ...photo, url: `${photo.url}/../secret` }], 'business-a')).toThrow();
    expect(() => validateServiceMedia([{ ...photo, kind: 'VIDEO' }], 'business-a')).toThrow();
    expect(() => validateServiceMedia(Array(11).fill(photo), 'business-a')).toThrow('10');
  });
  it('validates typed minutes, price, availability and nested media on the server', async () => {
    const dto = (extra: any) => plainToInstance(CreateSalonServiceDto, { name: 'Haircut', price: 500, durationMinutes: 37, ...extra });
    expect(await validate(dto({ media: [photo] }))).toHaveLength(0);
    for (const extra of [{ durationMinutes: 0 }, { durationMinutes: 1.5 }, { durationMinutes: 1441 }, { price: -10 }, { price: 1.111 }, { media: [{ url: '', kind: 'SVG' }] }, { status: 'INVALID' }]) {
      expect((await validate(dto(extra))).length).toBeGreaterThan(0);
    }
  });
  function setup() {
    const db = { $queryRawUnsafe: jest.fn(), $executeRawUnsafe: jest.fn(), businessTaxProfile: { findFirst: jest.fn().mockResolvedValue(null) }, businessIndustryPack: { findUnique: jest.fn().mockResolvedValue(null) } };
    return { db, salon: new SalonService(db as any) };
  }
  it('writes uploaded bytes and returns an owned file reference', async () => {
    const { salon } = setup();
    const result = await salon.uploadServiceMedia('business-a', png, 'Style.png');
    expect(result).toMatchObject({ kind: 'IMAGE', name: 'Style.png' });
    expect(result.url).toMatch(/^\/uploads\/salon-services\/business-a\/[a-f0-9-]+\.png$/);
    expect(mkdir).toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalledWith(expect.stringContaining('salon-services'), expect.any(Buffer), { flag: 'wx' });
    await expect(salon.uploadServiceMedia('../elsewhere', png)).rejects.toThrow('Business');
  });
  it('persists gallery references with a service and returns them to customers', async () => {
    const { db, salon } = setup();
    db.$queryRawUnsafe.mockResolvedValue([{ id: 'service-1', name: 'Haircut', price: 500, media: [photo, video], includedItems: [] }]);
    const created = await salon.createService({ businessId: 'business-a', name: 'Haircut', price: 500, durationMinutes: 37, offerPrice: 1, media: [photo, video] });
    const insert = db.$queryRawUnsafe.mock.calls[0];
    expect(insert[0]).toContain('$13::jsonb');
    expect(insert[8]).toBeNull();
    expect(insert[13]).toBe(JSON.stringify([photo, video]));
    expect(created.media).toEqual([photo, video]);
    expect(created.payableAmount).toBe(500);
    expect((await salon.listServices('business-a', true))[0].media).toEqual([photo, video]);
    expect(db.$queryRawUnsafe.mock.calls[1][0]).toContain("status = 'AVAILABLE'");
    expect(access).toHaveBeenCalledTimes(2);
  });
  it('does not modify or delete services belonging to another business', async () => {
    const { db, salon } = setup();
    db.$queryRawUnsafe.mockResolvedValue([]); db.$executeRawUnsafe.mockResolvedValue(0);
    await expect(salon.updateService('foreign', { price: 1 }, 'business-b')).rejects.toThrow('not found');
    await expect(salon.toggleServiceStatus('foreign', 'business-b')).rejects.toThrow('not found');
    await expect(salon.deleteService('foreign', 'business-b')).rejects.toThrow('not found');
    expect(db.$queryRawUnsafe.mock.calls[0]).toEqual([expect.stringContaining('business_id = $2'), 'foreign', 'business-b']);
    expect(db.$executeRawUnsafe.mock.calls[0]).toEqual([expect.stringContaining('business_id = $2'), 'foreign', 'business-b']);
  });
  it('keeps service uploads and mutations authenticated', () => {
    for (const method of ['uploadServiceMedia', 'createService', 'updateService', 'deleteService', 'toggleServiceStatus'] as const) {
      expect(Reflect.getMetadata(IS_PUBLIC_ROUTE, SalonController.prototype[method])).not.toBe(true);
    }
  });
});
