import { BadRequestException } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export async function saveMediaImage(
  value: string,
  folder: 'notifications' | 'chat' | 'category-banners' | 'vibes',
  uploadsRoot = join(process.cwd(), 'uploads'),
): Promise<string> {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(value);
  if (!match) throw new BadRequestException('Choose a JPEG, PNG or WebP image');
  const bytes = Buffer.from(match[2]!, 'base64');
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new BadRequestException('Image must be under 5 MB');
  const kind = match[1]!;
  const valid = kind === 'jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8
    : kind === 'png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw new BadRequestException('Image contents do not match its file type');
  const directory = join(uploadsRoot, folder);
  await mkdir(directory, { recursive: true });
  const name = `${randomUUID()}.${kind === 'jpeg' ? 'jpg' : kind}`;
  await writeFile(join(directory, name), bytes);
  return `/uploads/${folder}/${name}`;
}
