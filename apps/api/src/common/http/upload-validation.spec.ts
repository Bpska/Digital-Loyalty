import { BadRequestException } from '@nestjs/common';
import { DEFAULT_MEDIA_MIMES, validateUploadedBuffer } from './upload-validation';

describe('validateUploadedBuffer', () => {
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const validWebp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(4)]);
  const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n');

  it('accepts valid PNG, JPEG, WebP, and PDF buffers', () => {
    expect(validateUploadedBuffer(validPng, 'image/png').mimeType).toBe('image/png');
    expect(validateUploadedBuffer(validJpeg, 'image/jpeg').mimeType).toBe('image/jpeg');
    expect(validateUploadedBuffer(validWebp, 'image/webp').mimeType).toBe('image/webp');
    expect(
      validateUploadedBuffer(validPdf, 'application/pdf', { allowedMimes: DEFAULT_MEDIA_MIMES }).mimeType,
    ).toBe('application/pdf');
  });

  it('rejects SVG, HTML, and spoofed MIME types', () => {
    expect(() => validateUploadedBuffer(Buffer.from('<svg/>'), 'image/svg+xml')).toThrow(BadRequestException);
    expect(() => validateUploadedBuffer(Buffer.from('<script/>'), 'text/html')).toThrow(BadRequestException);
    expect(() => validateUploadedBuffer(Buffer.from('not-a-png'), 'image/png')).toThrow(BadRequestException);
  });

  it('rejects empty and oversized files', () => {
    expect(() => validateUploadedBuffer(Buffer.alloc(0), 'image/png')).toThrow(BadRequestException);
    expect(() => validateUploadedBuffer(validPng, 'image/png', { maxBytes: 4 })).toThrow(BadRequestException);
  });
});
