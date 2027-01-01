

import { publicBranch, withoutPrivateKeys } from './branch-privacy';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { v7 as uuidv7 } from 'uuid';
import { AuditService } from '../../common/audit/audit.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { saveMediaImage } from '../../common/media-image';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateBranchDto } from './dto/create-branch.dto';
import type { UpdateBranchDto } from './dto/update-branch.dto';
import { isHotelStayCategory } from '../setup/industry-pack';

const branchSelect = {
  id: true,
  businessId: true,
  name: true,
  code: true,
  phone: true,
  addressLine1: true,
  addressLine2: true,
  city: true,
  state: true,
  postalCode: true,
  latitude: true,
  longitude: true,
  geofenceRadiusMeters: true,
  isPrimary: true,
  isActive: true,
  metadata: true,
  business: {
    select: {
      id: true,
      businessCode: true,
      name: true,
      category: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BranchSelect;

@Injectable()
export class BranchesService {
  constructor(
    private readonly tenantDb: TenantPrismaService,
    @Optional() private readonly audit?: AuditService,
  ) { }

  async uploadMedia(businessId: string, dataUrl: string, purpose?: 'cafe-photo') {
    if (purpose === 'cafe-photo') {
      const url = await saveMediaImage(dataUrl, 'branches');
      const fileName = basename(url);
      if (this.audit) {
        const { size } = await stat(join(process.cwd(), 'uploads', 'branches', fileName));
        await this.audit.record({
          businessId,
          action: 'BRANCH_MEDIA_UPLOADED',
          entityType: 'BranchMedia',
          recordId: fileName,
          after: { url, kind: 'IMAGE', sizeBytes: size },
        });
      }
      return { url, kind: 'IMAGE' };
    }

    const match = /^data:(image|video)\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl || '');
    if (!match) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid image or video data URL', HttpStatus.BAD_REQUEST);
    }
    const [, rawKind = 'image', rawExt = 'png', base64Data = ''] = match;
    const mediaKind = rawKind.toUpperCase();
    let ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ext === 'jpeg') ext = 'jpg';
    if (ext === 'quicktime') ext = 'mov';
    if (ext === 'xmsvideo') ext = 'avi';
    if (!ext) ext = mediaKind === 'VIDEO' ? 'mp4' : 'png';
    const allowed = mediaKind === 'VIDEO' ? ['mp4', 'webm', 'mov'] : ['png', 'jpg', 'webp', 'gif', 'avif'];
    const maxBytes = (mediaKind === 'VIDEO' ? 50 : 8) * 1024 * 1024;
    if (!allowed.includes(ext) || (base64Data.length * 3) / 4 > maxBytes) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, mediaKind === 'VIDEO' ? 'Upload an MP4, WebM or MOV video up to 50 MB' : 'Upload a JPG, PNG or WebP image up to 8 MB', HttpStatus.BAD_REQUEST);
    }

    const dir = join(process.cwd(), 'uploads', 'branches');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const fileName = `${uuidv7()}.${ext}`;
    const buffer = Buffer.from(base64Data, 'base64');
    writeFileSync(join(dir, fileName), buffer);
    const url = `/uploads/branches/${fileName}`;
    await this.audit?.record({
      businessId,
      action: 'BRANCH_MEDIA_UPLOADED',
      entityType: 'BranchMedia',
      recordId: fileName,
      after: { url, kind: mediaKind, sizeBytes: buffer.length },
    });
    return { url, kind: mediaKind };
  }

  private async resolveTargetBranch(tx: any, businessId: string, branchId?: string) {
    if (branchId && branchId.trim()) {
      const explicit = await tx.branch.findFirst({
        where: { id: branchId.trim(), businessId, deletedAt: null },
        select: { id: true, metadata: true },
      });
      if (explicit) return explicit;
    }
    const primary = await tx.branch.findFirst({
      where: { businessId, deletedAt: null, isPrimary: true },
      select: { id: true, metadata: true },
      orderBy: { createdAt: 'asc' },
    });
    if (primary) return primary;
    return tx.branch.findFirst({
      where: { businessId, deletedAt: null },
      select: { id: true, metadata: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getHighlights(businessId: string, branchId?: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const branch = await this.resolveTargetBranch(tx, businessId, branchId);
      if (!branch) return { branchId: null, highlightPhotos: [] };
      const meta = (branch.metadata && typeof branch.metadata === 'object' ? branch.metadata : {}) as Record<string, unknown>;
      const highlightPhotos = Array.isArray(meta.highlightPhotos)
        ? meta.highlightPhotos.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : [];
      return { branchId: branch.id, highlightPhotos };
    });
  }

  async updateHighlights(
    businessId: string,
    dto: { urls: string[]; action?: 'add' | 'remove' | 'toggle'; branchId?: string },
  ) {
    const action = dto.action || 'add';
    const rawUrls = Array.isArray(dto.urls) ? dto.urls : [];
    const normalizedUrls: string[] = [];
    for (const raw of rawUrls) {
      const val = String(raw || '').trim();
      if (!val) continue;
      if (/\.(mp4|mov|webm)(\?|$)/i.test(val) || val.startsWith('data:video/')) continue;
      if (val.startsWith('data:image/')) {
        const uploaded = await this.uploadMedia(businessId, val);
        if (uploaded?.url) normalizedUrls.push(uploaded.url);
      } else {
        normalizedUrls.push(val);
      }
    }

    return this.tenantDb.forTenant(businessId, async (tx) => {
      const branch = await this.resolveTargetBranch(tx, businessId, dto.branchId);
      if (!branch) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      }
      const existingMeta = (branch.metadata && typeof branch.metadata === 'object'
        ? branch.metadata
        : {}) as Record<string, unknown>;
      const current = Array.isArray(existingMeta.highlightPhotos)
        ? existingMeta.highlightPhotos.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : [];

      const added: string[] = [];
      const removed: string[] = [];
      let next = [...current];

      for (const url of normalizedUrls) {
        const exists = next.includes(url);
        if (action === 'remove') {
          if (exists) {
            next = next.filter((u) => u !== url);
            removed.push(url);
          }
        } else if (action === 'toggle') {
          if (exists) {
            next = next.filter((u) => u !== url);
            removed.push(url);
          } else {
            next.push(url);
            added.push(url);
          }
        } else {
          if (!exists) {
            next.push(url);
            added.push(url);
          }
        }
      }

      if (next.length > 50) next = next.slice(-50);

      await tx.branch.update({
        where: { id: branch.id },
        data: {
          metadata: {
            ...existingMeta,
            highlightPhotos: next,
          } as Prisma.InputJsonObject,
        },
      });

      await this.audit?.record(
        {
          businessId,
          action: 'BRANCH_HIGHLIGHTS_UPDATED',
          entityType: 'Branch',
          entityId: branch.id,
          recordId: branch.id,
          before: { highlightPhotos: current },
          after: { highlightPhotos: next, added, removed },
        },
        tx,
      );

      return { branchId: branch.id, highlightPhotos: next, added, removed };
    });
  }

  list(businessId: string) {
    return this.tenantDb.forTenant(businessId, (tx) => tx.branch.findMany({
      where: { businessId, deletedAt: null },
      select: branchSelect,
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    })).then((branches) => branches.map(publicBranch));
  }

  async get(businessId: string, branchId: string) {
    const branch = await this.tenantDb.forTenant(businessId, (tx) => tx.branch.findFirst({
      where: { id: branchId, businessId, deletedAt: null },
      select: branchSelect,
    }));
    if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
    return publicBranch(branch);
  }

  create(businessId: string, dto: CreateBranchDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      if (dto.isPrimary) await tx.branch.updateMany({ where: { businessId, isPrimary: true }, data: { isPrimary: false } });
      const branch = await tx.branch.create({
        data: {
          id: uuidv7(), businessId, name: dto.name.trim(), code: dto.code.trim().toUpperCase(),
          addressLine1: dto.addressLine1.trim(), city: dto.city.trim(), state: dto.state.trim(),
          postalCode: dto.postalCode.trim(),
          ...(dto.latitude === undefined ? {} : { latitude: dto.latitude }),
          ...(dto.longitude === undefined ? {} : { longitude: dto.longitude }),
          ...(dto.addressLine2 === undefined ? {} : { addressLine2: dto.addressLine2.trim() }),
          ...(dto.phone === undefined ? {} : { phone: dto.phone }),
          ...(dto.geofenceRadiusMeters === undefined ? {} : { geofenceRadiusMeters: dto.geofenceRadiusMeters }),
          ...(dto.isPrimary === undefined ? {} : { isPrimary: dto.isPrimary }),
          ...(dto.metadata === undefined ? {} : { metadata: withoutPrivateKeys(dto.metadata) as Prisma.InputJsonObject }),
        },
        select: branchSelect,
      });
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.created', businessId, branchId: branch.id, aggregateId: branch.id, payload: { branchId: branch.id } } });
      await this.audit?.record(
        {
          businessId,
          businessCode: branch.business.businessCode,
          action: 'BRANCH_CREATED',
          entityType: 'Branch',
          entityId: branch.id,
          recordId: branch.id,
          after: {
            name: branch.name,
            code: branch.code,
            city: branch.city,
            state: branch.state,
            isPrimary: branch.isPrimary,
          },
        },
        tx,
      );
      return publicBranch(branch);
    });
  }

  update(businessId: string, branchId: string, dto: UpdateBranchDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const exists = await tx.branch.findFirst({
        where: { id: branchId, businessId, deletedAt: null },
        select: {
          id: true,
          name: true,
          code: true,
          phone: true,
          addressLine1: true,
          city: true,
          state: true,
          postalCode: true,
          isPrimary: true,
          isActive: true,
          metadata: true,
        },
      });
      if (!exists) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      if (dto.isPrimary) await tx.branch.updateMany({ where: { businessId, isPrimary: true, id: { not: branchId } }, data: { isPrimary: false } });
      if (dto.metadata && typeof dto.metadata === 'object') {
        const meta = dto.metadata as Record<string, unknown>;
        const rawVpa = typeof meta.upiVpa === 'string' ? meta.upiVpa.trim() : typeof meta.upiId === 'string' ? meta.upiId.trim() : undefined;
        if (rawVpa && !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(rawVpa)) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a valid UPI ID (e.g. merchant@bank)', HttpStatus.BAD_REQUEST);
        }
      }
      const data = { ...dto, ...(dto.metadata === undefined ? {} : { metadata: { ...(exists.metadata as Prisma.JsonObject || {}), ...withoutPrivateKeys(dto.metadata) } }) } as Prisma.BranchUpdateInput;
      const branch = await tx.branch.update({ where: { id: branchId }, data, select: branchSelect });
      if (isHotelStayCategory(branch.business?.category)) {
        const metadata = (dto.metadata || {}) as Record<string, unknown>;
        if (metadata.hotelStarRating !== undefined && metadata.hotelStarRating !== '' && (!Number.isInteger(Number(metadata.hotelStarRating)) || Number(metadata.hotelStarRating) < 1 || Number(metadata.hotelStarRating) > 5)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Hotel star category must be between 1 and 5', HttpStatus.BAD_REQUEST);
        if (typeof metadata.hotelContactEmail === 'string' && metadata.hotelContactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(metadata.hotelContactEmail.trim())) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a valid hotel contact email', HttpStatus.BAD_REQUEST);
        await tx.hotelProperty.updateMany({
          where: { businessId, branchId },
          data: {
            ...(dto.addressLine1 === undefined ? {} : { addressLine1: dto.addressLine1 }),
            ...(dto.addressLine2 === undefined ? {} : { addressLine2: dto.addressLine2 }),
            ...(dto.city === undefined ? {} : { city: dto.city }),
            ...(dto.state === undefined ? {} : { state: dto.state }),
            ...(dto.postalCode === undefined ? {} : { postalCode: dto.postalCode }),
            ...(dto.latitude === undefined ? {} : { latitude: dto.latitude }),
            ...(dto.longitude === undefined ? {} : { longitude: dto.longitude }),
            ...(dto.phone === undefined ? {} : { contactPhone: dto.phone }),
            ...(typeof metadata.description === 'string' ? { description: metadata.description } : {}),
            ...(metadata.hotelStarRating !== undefined ? { starRating: metadata.hotelStarRating === '' ? null : Number(metadata.hotelStarRating) } : {}),
            ...(typeof metadata.hotelContactEmail === 'string' ? { contactEmail: metadata.hotelContactEmail.trim() || null } : {}),
            ...(typeof metadata.houseRules === 'string' ? { houseRules: metadata.houseRules } : {}),
            ...(typeof metadata.checkInTime === 'string' && /^\d{2}:\d{2}$/.test(metadata.checkInTime) ? { checkInTime: metadata.checkInTime } : {}),
            ...(typeof metadata.checkOutTime === 'string' && /^\d{2}:\d{2}$/.test(metadata.checkOutTime) ? { checkOutTime: metadata.checkOutTime } : {}),
          },
        });
      }
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.updated', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
      await this.audit?.record(
        {
          businessId,
          businessCode: branch.business.businessCode,
          action: 'BRANCH_UPDATED',
          entityType: 'Branch',
          entityId: branchId,
          recordId: branchId,
          before: exists,
          after: {
            id: branch.id,
            name: branch.name,
            code: branch.code,
            phone: branch.phone,
            addressLine1: branch.addressLine1,
            city: branch.city,
            state: branch.state,
            postalCode: branch.postalCode,
            isPrimary: branch.isPrimary,
            isActive: branch.isActive,
          },
        },
        tx,
      );
      return publicBranch(branch);
    });
  }

  async remove(businessId: string, branchId: string): Promise<void> {
    await this.tenantDb.forTenant(businessId, async (tx) => {
      const branch = await tx.branch.findFirst({
        where: { id: branchId, businessId, deletedAt: null },
        select: { id: true, name: true, code: true, isPrimary: true, isActive: true },
      });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      if (branch.isPrimary) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Primary branch cannot be deleted', HttpStatus.CONFLICT);
      await tx.branch.update({ where: { id: branchId }, data: { deletedAt: new Date(), isActive: false } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.deleted', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
      await this.audit?.record(
        {
          businessId,
          action: 'BRANCH_DELETED',
          entityType: 'Branch',
          entityId: branchId,
          recordId: branchId,
          before: { name: branch.name, code: branch.code, isActive: branch.isActive },
          after: { name: branch.name, code: branch.code, isActive: false, deleted: true },
        },
        tx,
      );
    });
  }
}
