jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
jest.mock('node:fs/promises', () => ({ mkdir: jest.fn(), writeFile: jest.fn(), unlink: jest.fn() }));
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { IdentityService } from './identity.service';
import { IdentityController } from './identity.controller';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aO4cAAAAASUVORK5CYII=';

describe('owner profile photo persistence', () => {
  let service: IdentityService;
  let db: any;
  beforeEach(() => {
    jest.resetAllMocks();
    (mkdir as jest.Mock).mockResolvedValue(undefined);
    (writeFile as jest.Mock).mockResolvedValue(undefined);
    (unlink as jest.Mock).mockResolvedValue(undefined);
    const stored = { id: 'owner-1', name: 'Owner', avatarKey: null, memberships: [] };
    db = { user: {
      findFirst: jest.fn().mockResolvedValue({ id: 'owner-1' }),
      findUnique: jest.fn().mockImplementation(async () => stored),
      update: jest.fn().mockImplementation(async ({ data }) => Object.assign(stored, data)),
    } };
    service = new IdentityService(db, {} as any, {} as any, {} as any);
  });

  it('stores the file and saves its reference on the authenticated user record', async () => {
    const result = await service.uploadProfilePhoto('owner-1', png);
    expect(writeFile).toHaveBeenCalledWith(expect.stringContaining('avatars'), expect.any(Buffer), { flag: 'wx' });
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: 'owner-1' }, data: { avatarKey: result.avatarUrl } });
    expect(result.avatarUrl).toMatch(/^\/uploads\/avatars\/.+\.png$/);
    expect((await service.me('owner-1')).avatarUrl).toBe(result.avatarUrl);
  });

  it('uses the session owner rather than a user ID submitted in the request body', async () => {
    const controller = new IdentityController(service);
    const upload = jest.spyOn(service, 'uploadProfilePhoto').mockResolvedValue({ avatarUrl: '/uploads/avatars/photo.png' });
    await controller.uploadPhoto({ userId: 'owner-1' } as any, { dataUrl: png, userId: 'someone-else' } as any);
    expect(upload).toHaveBeenCalledWith('owner-1', png);
  });

  it.each(['data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', 'https://example.test/photo.png', 'data:image/png;base64,PGh0bWw+bWFsaWNpb3VzPC9odG1sPg=='])('rejects unsupported or disguised files: %s', async (file) => {
    await expect(service.uploadProfilePhoto('owner-1', file)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(writeFile).not.toHaveBeenCalled();
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('rejects files larger than 5 MB before storing them', async () => {
    await expect(service.uploadProfilePhoto('owner-1', `data:image/png;base64,${Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64')}`)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('does not change the database if file storage fails', async () => {
    (writeFile as jest.Mock).mockRejectedValueOnce(new Error('Storage unavailable'));
    await expect(service.uploadProfilePhoto('owner-1', png)).rejects.toThrow('Storage unavailable');
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('cleans up the new file if the database update fails', async () => {
    db.user.update.mockRejectedValueOnce(new Error('Database unavailable'));
    await expect(service.uploadProfilePhoto('owner-1', png)).rejects.toThrow('Database unavailable');
    expect(unlink).toHaveBeenCalledWith(expect.stringContaining('.png'));
  });

  it('rejects an inactive or missing owner before storing anything', async () => {
    db.user.findFirst.mockResolvedValueOnce(null);
    await expect(service.uploadProfilePhoto('owner-1', png)).rejects.toMatchObject({ code: 'RESOURCE_NOT_FOUND' });
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('includes the saved photo when serializing a new login session', () => {
    const result = (service as any).toAuthenticatedUser({ id: 'owner-1', avatarKey: '/uploads/avatars/saved.png' }, undefined);
    expect(result.avatarUrl).toBe('/uploads/avatars/saved.png');
  });
});
