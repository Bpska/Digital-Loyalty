import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { isPrivateHotelMediaTag } from './hotel-media-url';

const types: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime' };

@Injectable()
export class HotelPrivateMediaService {
  constructor(
    private readonly db: TenantPrismaService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  private async resolveLocalHotelUpload(
    value: string | null | undefined,
    roots = [
      resolve(process.cwd(), 'uploads'),
      resolve(process.cwd(), 'apps', 'api', 'uploads'),
      resolve(process.cwd(), '..', '..', 'uploads'),
    ],
  ) {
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

  async file(businessId: string, id: string, roots = [resolve(process.cwd(), 'uploads'), resolve(process.cwd(), 'apps', 'api', 'uploads'), resolve(process.cwd(), '..', '..', 'uploads')]) {
    if (!businessId) throw new NotFoundException('Hotel media not found');
    const value = await this.db.forTenant(businessId, async tx => {
      const current = await tx.propertyMediaAsset.findFirst({ where: { id, property: { businessId } }, select: { url: true } });
      if (current) return current.url;
      const legacy = await tx.hotelPropertyMedia.findFirst({ where: { id, property: { businessId } }, select: { key: true } });
      return legacy?.key;
    });
    return this.resolveLocalHotelUpload(value, roots);
  }

  async publicFile(id: string, roots = [resolve(process.cwd(), 'uploads'), resolve(process.cwd(), 'apps', 'api', 'uploads'), resolve(process.cwd(), '..', '..', 'uploads')]) {
    if (!this.prisma) throw new NotFoundException('Hotel media not found');
    const asset = await this.prisma.propertyMediaAsset.findFirst({
      where: {
        id,
        OR: [{ roomId: null }, { room: { status: 'ACTIVE' } }],
        property: {
          business: { status: 'ACTIVE', deletedAt: null },
        },
      },
      select: { url: true, tag: true },
    });
    if (!asset || isPrivateHotelMediaTag(asset.tag)) {
      throw new NotFoundException('Hotel media not found');
    }
    return this.resolveLocalHotelUpload(asset.url, roots);
  }
}
