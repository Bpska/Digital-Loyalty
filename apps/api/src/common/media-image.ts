import { BadRequestException } from '@nestjs/common';
import { mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';

export type MediaImageFolder = 'notifications' | 'chat' | 'category-banners' | 'vibes' | 'statuses' | 'branches' | 'menu';

export function decodeMediaImage(value: string, maxMegabytes = 5) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(value);
  if (!match) throw new BadRequestException('Choose a JPEG, PNG or WebP image');
  const bytes = Buffer.from(match[2]!, 'base64');
  if (!bytes.length || bytes.length > maxMegabytes * 1024 * 1024) {
    throw new BadRequestException(`Image must be under ${maxMegabytes} MB`);
  }
  const kind = match[1]!;
  const valid = kind === 'jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8
    : kind === 'png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw new BadRequestException('Image contents do not match its file type');
  return { bytes, kind };
}

export async function saveMediaImage(
  value: string,
  folder: MediaImageFolder,
  uploadsRoot = join(process.cwd(), 'uploads'),
): Promise<string> {
  const { bytes, kind } = decodeMediaImage(value);
  const directory = join(uploadsRoot, folder);
  await mkdir(directory, { recursive: true });
  const name = `${randomUUID()}.${kind === 'jpeg' ? 'jpg' : kind}`;
  await writeFile(join(directory, name), bytes);
  return `/uploads/${folder}/${name}`;
}

function defaultUploadRoots(): string[] {
  return [
    resolve(join(process.cwd(), 'uploads')),
    resolve(join(process.cwd(), '..', '..', 'uploads')),
  ];
}

/** Safely deletes an uploaded media file inside a single dedicated uploads subfolder. */
export async function deleteMediaImage(
  url: string | null | undefined,
  folder: 'statuses',
  uploadsRoots = defaultUploadRoots(),
): Promise<boolean> {
  if (typeof url !== 'string') return false;
  const cleanUrl = url.trim().split('?')[0] ?? '';
  const match = /^\/uploads\/statuses\/([A-Za-z0-9-]+\.(?:jpg|jpeg|png|webp))$/.exec(cleanUrl);
  if (!match) return false;
  const fileName = match[1]!;
  let deleted = false;
  for (const root of uploadsRoots) {
    const folderDir = resolve(root, folder);
    const candidate = resolve(folderDir, fileName);
    if (!candidate.startsWith(folderDir + sep)) continue;
    try {
      await unlink(candidate);
      deleted = true;
    } catch {
      // Ignore missing files or inaccessible alternate roots
    }
  }
  return deleted;
}

/** Removes orphaned status image files older than maxAgeMs from the dedicated statuses folder. */
export async function purgeExpiredMediaFiles(
  folder: 'statuses',
  maxAgeMs: number,
  activeUrls: Set<string>,
  nowMs = Date.now(),
  uploadsRoots = defaultUploadRoots(),
): Promise<number> {
  let removed = 0;
  for (const root of uploadsRoots) {
    const folderDir = resolve(root, folder);
    let entries: string[];
    try {
      entries = await readdir(folderDir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!/^[A-Za-z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(entry)) continue;
      const publicUrl = `/uploads/${folder}/${entry}`;
      if (activeUrls.has(publicUrl)) continue;
      const candidate = resolve(folderDir, entry);
      if (!candidate.startsWith(folderDir + sep)) continue;
      try {
        const info = await stat(candidate);
        if (info.isFile() && info.mtimeMs + maxAgeMs <= nowMs) {
          await unlink(candidate);
          removed += 1;
        }
      } catch {
        // Ignore transient fs errors
      }
    }
  }
  return removed;
}
