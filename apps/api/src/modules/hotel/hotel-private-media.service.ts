import { Injectable, NotFoundException } from '@nestjs/common';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { TenantPrismaService } from '../../database/tenant-prisma.service';

const types: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime' };

@Injectable()
export class HotelPrivateMediaService {
  constructor(private readonly db: TenantPrismaService) {}

  async file(businessId: string, id: string, roots = [resolve(process.cwd(), 'uploads'), resolve(process.cwd(), '..', '..', 'uploads')]) {
    if (!businessId) throw new NotFoundException('Hotel media not found');
    const value = await this.db.forTenant(businessId, async tx => {
      const current = await tx.propertyMediaAsset.findFirst({ where: { id, property: { businessId } }, select: { url: true } });
      if (current) return current.url;
      const legacy = await tx.hotelPropertyMedia.findFirst({ where: { id, property: { businessId } }, select: { key: true } });
      return legacy?.key;
    });
    if (!value) throw new NotFoundException('Hotel media not found');
    let path: string;
    try { path = decodeURIComponent(new URL(value, 'http://local.invalid').pathname); }
    catch { throw new NotFoundException('Hotel media not found'); }
    // Stored URLs identify local files, never an arbitrary remote fetch or path.
    if (!/^\/uploads\/hotel\/[A-Za-z0-9_-]+\.[a-zA-Z0-9]+$/.test(path)) throw new NotFoundException('Hotel media not found');
    const type = types[extname(path).toLowerCase()];
    if (!type) throw new NotFoundException('Hotel media not found');
    for (const root of roots) {
      const candidate = resolve(root, path.slice('/uploads/'.length));
      if (!candidate.startsWith(resolve(root) + sep)) continue;
      try { const file = await stat(candidate); if (file.isFile()) return { path: candidate, size: file.size, type }; } catch { /* Try legacy upload root. */ }
    }
    throw new NotFoundException('Hotel media not found');
  }
}
