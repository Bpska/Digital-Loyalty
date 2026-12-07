import { BadRequestException } from '@nestjs/common';

export function decodeServiceMedia(dataUrl: string) {
  const match = /^data:(image\/(?:png|jpeg|webp)|video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl || '');
  if (!match) throw new BadRequestException('Choose a PNG, JPEG, WebP, MP4 or WebM file.');
  const mime = match[1]!;
  const buffer = Buffer.from(match[2]!, 'base64');
  const video = mime.startsWith('video/');
  if (!buffer.length || buffer.length > (video ? 25 : 5) * 1024 * 1024) {
    throw new BadRequestException(video ? 'Videos must be 25 MB or smaller.' : 'Photos must be 5 MB or smaller.');
  }
  const signatures: Record<string, boolean> = {
    'image/png': buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/jpeg': buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255,
    'image/webp': buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
    'video/mp4': buffer.toString('ascii', 4, 8) === 'ftyp',
    'video/webm': buffer.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])),
  };
  if (!signatures[mime]) throw new BadRequestException('The file contents do not match its format.');
  return { buffer, kind: video ? 'VIDEO' as const : 'IMAGE' as const, extension: mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1] };
}

export function validateServiceMedia(media: any[], businessId: string) {
  if (!businessId || !/^[a-zA-Z0-9-]+$/.test(businessId)) throw new BadRequestException('Business is required');
  if (!Array.isArray(media) || media.length > 10) throw new BadRequestException('Add up to 10 service photos and videos.');
  return media.map((asset) => {
    const prefix = `/uploads/salon-services/${businessId}/`;
    const filename = typeof asset?.url === 'string' && asset.url.startsWith(prefix) ? asset.url.slice(prefix.length) : '';
    const extension = filename.split('.').pop();
    if (!/^[a-f0-9-]+\.(png|jpg|webp|mp4|webm)$/.test(filename) ||
      (asset.kind === 'IMAGE' ? !['png', 'jpg', 'webp'].includes(extension!) : asset.kind !== 'VIDEO' || !['mp4', 'webm'].includes(extension!))) {
      throw new BadRequestException('Use service files uploaded by this business.');
    }
    return { url: asset.url as string, kind: asset.kind as 'IMAGE' | 'VIDEO', name: String(asset.name || '').slice(0, 200) };
  });
}
