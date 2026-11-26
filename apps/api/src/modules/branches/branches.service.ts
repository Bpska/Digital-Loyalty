import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateBranchDto } from './dto/create-branch.dto';
import type { UpdateBranchDto } from './dto/update-branch.dto';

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
      name: true,
      category: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BranchSelect;

@Injectable()
export class BranchesService {
  constructor(private readonly tenantDb: TenantPrismaService) {}

  async uploadMedia(_businessId: string, dataUrl: string) {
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

    const dir = join(process.cwd(), 'uploads', 'branches');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const fileName = `${uuidv7()}.${ext}`;
    const buffer = Buffer.from(base64Data, 'base64');
    writeFileSync(join(dir, fileName), buffer);
    return { url: `/uploads/branches/${fileName}`, kind: mediaKind };
  }

  list(businessId: string) {
    return this.tenantDb.forTenant(businessId, (tx) => tx.branch.findMany({
      where: { businessId, deletedAt: null },
      select: branchSelect,
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    }));
  }

  async get(businessId: string, branchId: string) {
    const branch = await this.tenantDb.forTenant(businessId, (tx) => tx.branch.findFirst({
      where: { id: branchId, businessId, deletedAt: null },
      select: branchSelect,
    }));
    if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
    return branch;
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
        },
        select: branchSelect,
      });
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.created', businessId, branchId: branch.id, aggregateId: branch.id, payload: { branchId: branch.id } } });
      return branch;
    });
  }

  update(businessId: string, branchId: string, dto: UpdateBranchDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const exists = await tx.branch.findFirst({ where: { id: branchId, businessId, deletedAt: null }, select: { id: true } });
      if (!exists) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      if (dto.isPrimary) await tx.branch.updateMany({ where: { businessId, isPrimary: true, id: { not: branchId } }, data: { isPrimary: false } });
      const branch = await tx.branch.update({ where: { id: branchId }, data: dto as Prisma.BranchUpdateInput, select: branchSelect });
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.updated', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
      return branch;
    });
  }

  async remove(businessId: string, branchId: string): Promise<void> {
    await this.tenantDb.forTenant(businessId, async (tx) => {
      const branch = await tx.branch.findFirst({ where: { id: branchId, businessId, deletedAt: null }, select: { isPrimary: true } });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      if (branch.isPrimary) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Primary branch cannot be deleted', HttpStatus.CONFLICT);
      await tx.branch.update({ where: { id: branchId }, data: { deletedAt: new Date(), isActive: false } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), eventType: 'branch.deleted', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
    });
  }
}
