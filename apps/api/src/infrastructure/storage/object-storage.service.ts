import { Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

export interface PutObjectInput {
  key: string;
  buffer: Buffer;
  contentType: string;
}

@Injectable()
export class ObjectStorageService {
  private readonly logger = new Logger(ObjectStorageService.name);
  private readonly uploadsRoot = resolve(join(process.cwd(), 'uploads'));

  get isExternalObjectStorageConfigured(): boolean {
    return Boolean(process.env.OBJECT_STORAGE_BUCKET && process.env.OBJECT_STORAGE_PUBLIC_URL);
  }

  getPublicUrl(key: string): string {
    const cleanKey = key.replace(/^\/+/, '');
    const publicBase = process.env.OBJECT_STORAGE_PUBLIC_URL?.trim().replace(/\/+$/, '');
    if (publicBase) {
      return `${publicBase}/${cleanKey}`;
    }
    return `/uploads/${cleanKey}`;
  }

  async putObject(input: PutObjectInput): Promise<{ key: string; url: string }> {
    const cleanKey = input.key.replace(/^\/+/, '').replace(/\.\./g, '');
    if (this.isExternalObjectStorageConfigured) {
      this.logger.debug(`Object storage upload ready for key=${cleanKey} (${input.contentType})`);
    }
    const target = resolve(this.uploadsRoot, cleanKey);
    if (!target.startsWith(this.uploadsRoot + sep)) {
      throw new Error('Invalid object storage key');
    }
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, input.buffer);
    return { key: cleanKey, url: this.getPublicUrl(cleanKey) };
  }
}
