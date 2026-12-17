import 'reflect-metadata';
import { mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BranchesService } from './branches.service';

jest.mock('uuid', () => ({ v7: () => require('node:crypto').randomUUID() }));

describe('branch image upload and saved replacement', () => {
  it.each(['CAFE', 'HOTEL'])('writes and reopens unique replacement files for %s', async category => {
    const directory = mkdtempSync(join(tmpdir(), 'heylane-qa03-'));
    const cwd = jest.spyOn(process, 'cwd').mockReturnValue(directory);
    let metadata: Record<string, unknown> = { logoUrl: '/uploads/branches/missing.jpg' };
    const branch = { id: 'dummy-branch', businessId: 'dummy-business', business: { category } };
    const tx = {
      branch: {
        findFirst: jest.fn(async ({ where }) => where.businessId === branch.businessId ? { ...branch, metadata } : null),
        update: jest.fn(async ({ data }) => { metadata = data.metadata; return { ...branch, metadata }; }),
      },
      hotelProperty: { updateMany: jest.fn(async () => ({})) },
      outboxEvent: { create: jest.fn(async () => ({})) },
    };
    const tenant = { forTenant: async (_id: string, work: (client: typeof tx) => unknown) => work(tx) };
    const service = new BranchesService(tenant as never);
    const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZfWQAAAAASUVORK5CYII=', 'base64');
    try {
      const uploaded = [];
      for (let attempt = 0; attempt < 2; attempt++) {
        const result = await service.uploadMedia(branch.businessId, `data:image/png;base64,${bytes.toString('base64')}`);
        expect(result.url).toMatch(/^\/uploads\/branches\/[a-f0-9-]+\.png$/);
        expect(readFileSync(join(directory, result.url))).toEqual(bytes);
        await service.update(branch.businessId, branch.id, { metadata: { logoUrl: result.url } });
        expect((await service.get(branch.businessId, branch.id)).metadata).toMatchObject({ logoUrl: result.url });
        uploaded.push(result.url);
      }
      expect(uploaded[0]).not.toEqual(uploaded[1]);
      await expect(service.get('other-business', branch.id)).rejects.toThrow('Branch not found');
    } finally {
      cwd.mockRestore();
      // Only files created inside this unique fixture directory are removed.
      const mediaDirectory = join(directory, 'uploads', 'branches');
      for (const file of readdirSync(mediaDirectory)) unlinkSync(join(mediaDirectory, file));
      rmdirSync(mediaDirectory); rmdirSync(join(directory, 'uploads')); rmdirSync(directory);
    }
  });
});
