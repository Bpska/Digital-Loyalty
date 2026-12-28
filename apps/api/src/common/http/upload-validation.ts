import { BadRequestException } from '@nestjs/common';

export interface UploadValidationOptions {
  maxBytes?: number;
  allowedMimes?: string[];
}

export const DEFAULT_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const DEFAULT_MEDIA_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'video/mp4',
  'video/webm',
];

const BLOCKED_MIMES = new Set([
  'image/svg+xml',
  'text/html',
  'application/xhtml+xml',
  'text/javascript',
  'application/javascript',
  'application/x-msdownload',
  'application/x-sh',
  'application/x-executable',
]);

function matchesMagicBytes(buffer: Buffer, mime: string): boolean {
  switch (mime) {
    case 'image/jpeg':
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      );
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
      );
    case 'application/pdf':
      return buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-';
    case 'video/mp4':
      return buffer.length >= 8 && buffer.toString('ascii', 4, 8) === 'ftyp';
    case 'video/webm':
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    default:
      return false;
  }
}

/**
 * Validates uploaded binary content against allow-listed MIME types, byte size limits,
 * and actual magic-byte file signatures. Rejects SVG/HTML/JS/executables unconditionally.
 */
export function validateUploadedBuffer(
  buffer: Buffer,
  mimeType: string,
  options: UploadValidationOptions = {},
): { mimeType: string; sizeBytes: number } {
  const normalizedMime = String(mimeType || '').split(';')[0]!.trim().toLowerCase();
  if (!normalizedMime || BLOCKED_MIMES.has(normalizedMime)) {
    throw new BadRequestException('Unsupported or unsafe file type');
  }

  const allowed = options.allowedMimes ?? DEFAULT_IMAGE_MIMES;
  if (!allowed.includes(normalizedMime)) {
    throw new BadRequestException(`Allowed file types: ${allowed.join(', ')}`);
  }

  const defaultMax = normalizedMime.startsWith('image/') ? 5 * 1024 * 1024 : 25 * 1024 * 1024;
  const maxBytes = options.maxBytes ?? defaultMax;

  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('Uploaded file is empty');
  }
  if (buffer.length > maxBytes) {
    throw new BadRequestException(`File exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB`);
  }

  if (!matchesMagicBytes(buffer, normalizedMime)) {
    throw new BadRequestException('File contents do not match the declared file type');
  }

  return { mimeType: normalizedMime, sizeBytes: buffer.length };
}
