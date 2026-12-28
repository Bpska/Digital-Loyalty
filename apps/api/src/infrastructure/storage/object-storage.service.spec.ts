import { buildSigV4Headers, ObjectStorageService } from './object-storage.service';

describe('ObjectStorageService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.OBJECT_STORAGE_ENDPOINT;
    delete process.env.OBJECT_STORAGE_BUCKET;
    delete process.env.OBJECT_STORAGE_ACCESS_KEY_ID;
    delete process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY;
    delete process.env.OBJECT_STORAGE_PUBLIC_URL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('builds deterministic AWS SigV4 Authorization headers', () => {
    const headers = buildSigV4Headers({
      method: 'PUT',
      url: new URL('https://example.r2.cloudflarestorage.com/bucket/test/img.webp'),
      region: 'auto',
      accessKeyId: 'AKIAEXAMPLE',
      secretAccessKey: 'SECRETEXAMPLE',
      payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      contentType: 'image/webp',
      now: new Date('2026-12-26T12:00:00.000Z'),
    });
    expect(headers.Authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE\/20261226\/auto\/s3\/aws4_request,/);
    expect(headers['x-amz-date']).toBe('20261226T120000Z');
  });

  it('reports external storage configured only when all credentials exist', () => {
    const service = new ObjectStorageService();
    expect(service.isExternalObjectStorageConfigured).toBe(false);
    process.env.OBJECT_STORAGE_ENDPOINT = 'https://s3.amazonaws.com';
    process.env.OBJECT_STORAGE_BUCKET = 'heylane-media';
    process.env.OBJECT_STORAGE_ACCESS_KEY_ID = 'key';
    process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY = 'secret';
    expect(service.isExternalObjectStorageConfigured).toBe(true);
  });

  it('returns public CDN URL when configured and local /uploads URL otherwise', () => {
    const service = new ObjectStorageService();
    expect(service.getPublicUrl('/hotel/room.webp')).toBe('/uploads/hotel/room.webp');
    process.env.OBJECT_STORAGE_PUBLIC_URL = 'https://cdn.heylane.in/';
    expect(service.getPublicUrl('/hotel/room.webp')).toBe('https://cdn.heylane.in/hotel/room.webp');
  });
});
