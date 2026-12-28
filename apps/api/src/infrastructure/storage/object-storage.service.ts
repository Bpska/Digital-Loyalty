import { Injectable, Logger } from '@nestjs/common';
import { createHash, createHmac } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { retryWithBackoff } from '../../common/resilience/retry-with-backoff';
import { CircuitBreaker } from '../../common/resilience/circuit-breaker';

export interface PutObjectInput {
  key: string;
  buffer: Buffer;
  contentType: string;
}

interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl?: string | undefined;
}

function sha256Hex(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest();
}

/**
 * Generates AWS Signature Version 4 headers for S3 / Cloudflare R2 / MinIO requests
 * using only Node.js built-in crypto (zero extra SDK dependencies).
 */
export function buildSigV4Headers(params: {
  method: 'PUT' | 'DELETE';
  url: URL;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  payloadHash: string;
  contentType?: string;
  now?: Date;
}): Record<string, string> {
  const now = params.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const service = 's3';
  const host = params.url.host;

  const canonicalHeadersList: Array<[string, string]> = [];
  if (params.contentType) {
    canonicalHeadersList.push(['content-type', params.contentType]);
  }
  canonicalHeadersList.push(
    ['host', host],
    ['x-amz-content-sha256', params.payloadHash],
    ['x-amz-date', amzDate],
  );
  canonicalHeadersList.sort(([a], [b]) => a.localeCompare(b));

  const canonicalHeaders = canonicalHeadersList.map(([k, v]) => `${k}:${v}\n`).join('');
  const signedHeaders = canonicalHeadersList.map(([k]) => k).join(';');
  const canonicalRequest = [
    params.method,
    params.url.pathname,
    params.url.search.replace(/^\?/, ''),
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/${params.region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const kDate = hmac(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, params.region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return {
    ...(params.contentType ? { 'Content-Type': params.contentType } : {}),
    Host: host,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': params.payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

@Injectable()
export class ObjectStorageService {
  private readonly logger = new Logger(ObjectStorageService.name);
  private readonly uploadsRoot = resolve(join(process.cwd(), 'uploads'));
  private readonly s3Breaker = new CircuitBreaker({
    name: 'object-storage-s3',
    failureThreshold: 5,
    resetTimeoutMs: 20_000,
    callTimeoutMs: 15_000,
  });

  private getS3Config(): S3Config | null {
    const endpoint = process.env.OBJECT_STORAGE_ENDPOINT?.trim();
    const bucket = process.env.OBJECT_STORAGE_BUCKET?.trim();
    const accessKeyId = process.env.OBJECT_STORAGE_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY?.trim();
    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
      return null;
    }
    return {
      endpoint: endpoint.replace(/\/+$/, ''),
      region: process.env.OBJECT_STORAGE_REGION?.trim() || 'auto',
      bucket,
      accessKeyId,
      secretAccessKey,
      publicUrl: process.env.OBJECT_STORAGE_PUBLIC_URL?.trim().replace(/\/+$/, ''),
    };
  }

  get isExternalObjectStorageConfigured(): boolean {
    return this.getS3Config() !== null;
  }

  getPublicUrl(key: string): string {
    const cleanKey = key.replace(/^\/+/, '');
    const publicBase = process.env.OBJECT_STORAGE_PUBLIC_URL?.trim().replace(/\/+$/, '');
    if (publicBase) {
      return `${publicBase}/${cleanKey}`;
    }
    return `/uploads/${cleanKey}`;
  }

  private sanitizeKey(key: string): string {
    const cleanKey = key.replace(/^\/+/, '').replace(/\\/g, '/').replace(/\.\./g, '');
    if (!cleanKey || cleanKey.includes('\0')) {
      throw new Error('Invalid object storage key');
    }
    return cleanKey;
  }

  async putObject(input: PutObjectInput): Promise<{ key: string; url: string }> {
    const cleanKey = this.sanitizeKey(input.key);
    const s3 = this.getS3Config();

    if (s3) {
      const targetUrl = new URL(`${s3.endpoint}/${s3.bucket}/${cleanKey}`);
      const payloadHash = sha256Hex(input.buffer);
      await this.s3Breaker.execute(() =>
        retryWithBackoff(
          async () => {
            const headers = buildSigV4Headers({
              method: 'PUT',
              url: targetUrl,
              region: s3.region,
              accessKeyId: s3.accessKeyId,
              secretAccessKey: s3.secretAccessKey,
              payloadHash,
              contentType: input.contentType,
            });
            const res = await fetch(targetUrl, {
              method: 'PUT',
              headers,
              body: new Uint8Array(input.buffer),
            });
            if (!res.ok) {
              throw new Error(`Object storage PUT failed with status ${res.status}`);
            }
          },
          { maxAttempts: 3, baseDelayMs: 250, maxDelayMs: 2000 },
        ),
      );
      this.logger.debug(`Uploaded object to S3/R2 key=${cleanKey}`);
      const url = s3.publicUrl ? `${s3.publicUrl}/${cleanKey}` : targetUrl.toString();
      return { key: cleanKey, url };
    }

    const target = resolve(this.uploadsRoot, cleanKey);
    if (!target.startsWith(this.uploadsRoot + sep)) {
      throw new Error('Invalid object storage key');
    }
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, input.buffer);
    return { key: cleanKey, url: this.getPublicUrl(cleanKey) };
  }

  async deleteObject(key: string): Promise<boolean> {
    const cleanKey = this.sanitizeKey(key);
    const s3 = this.getS3Config();

    if (s3) {
      const targetUrl = new URL(`${s3.endpoint}/${s3.bucket}/${cleanKey}`);
      const payloadHash = sha256Hex('');
      await retryWithBackoff(
        async () => {
          const headers = buildSigV4Headers({
            method: 'DELETE',
            url: targetUrl,
            region: s3.region,
            accessKeyId: s3.accessKeyId,
            secretAccessKey: s3.secretAccessKey,
            payloadHash,
          });
          const res = await fetch(targetUrl, { method: 'DELETE', headers });
          if (!res.ok && res.status !== 404) {
            throw new Error(`Object storage DELETE failed with status ${res.status}`);
          }
        },
        { maxAttempts: 3, baseDelayMs: 250, maxDelayMs: 2000 },
      );
      return true;
    }

    const target = resolve(this.uploadsRoot, cleanKey);
    if (!target.startsWith(this.uploadsRoot + sep)) {
      throw new Error('Invalid object storage key');
    }
    try {
      await unlink(target);
      return true;
    } catch {
      return false;
    }
  }
}
