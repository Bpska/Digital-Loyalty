"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BranchesService = void 0;
const common_1 = require("@nestjs/common");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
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
};
let BranchesService = class BranchesService {
    tenantDb;
    constructor(tenantDb) {
        this.tenantDb = tenantDb;
    }
    async uploadMedia(_businessId, dataUrl) {
        const match = /^data:(image|video)\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl || '');
        if (!match) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid image or video data URL', common_1.HttpStatus.BAD_REQUEST);
        }
        const [, rawKind = 'image', rawExt = 'png', base64Data = ''] = match;
        const mediaKind = rawKind.toUpperCase();
        let ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (ext === 'jpeg')
            ext = 'jpg';
        if (ext === 'quicktime')
            ext = 'mov';
        if (ext === 'xmsvideo')
            ext = 'avi';
        if (!ext)
            ext = mediaKind === 'VIDEO' ? 'mp4' : 'png';
        const dir = (0, node_path_1.join)(process.cwd(), 'uploads', 'branches');
        if (!(0, node_fs_1.existsSync)(dir))
            (0, node_fs_1.mkdirSync)(dir, { recursive: true });
        const fileName = `${(0, uuid_1.v7)()}.${ext}`;
        const buffer = Buffer.from(base64Data, 'base64');
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, fileName), buffer);
        return { url: `/uploads/branches/${fileName}`, kind: mediaKind };
    }
    list(businessId) {
        return this.tenantDb.forTenant(businessId, (tx) => tx.branch.findMany({
            where: { businessId, deletedAt: null },
            select: branchSelect,
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        }));
    }
    async get(businessId, branchId) {
        const branch = await this.tenantDb.forTenant(businessId, (tx) => tx.branch.findFirst({
            where: { id: branchId, businessId, deletedAt: null },
            select: branchSelect,
        }));
        if (!branch)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', common_1.HttpStatus.NOT_FOUND);
        return branch;
    }
    create(businessId, dto) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            if (dto.isPrimary)
                await tx.branch.updateMany({ where: { businessId, isPrimary: true }, data: { isPrimary: false } });
            const branch = await tx.branch.create({
                data: {
                    id: (0, uuid_1.v7)(), businessId, name: dto.name.trim(), code: dto.code.trim().toUpperCase(),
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
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), eventType: 'branch.created', businessId, branchId: branch.id, aggregateId: branch.id, payload: { branchId: branch.id } } });
            return branch;
        });
    }
    update(businessId, branchId, dto) {
        return this.tenantDb.forTenant(businessId, async (tx) => {
            const exists = await tx.branch.findFirst({ where: { id: branchId, businessId, deletedAt: null }, select: { id: true } });
            if (!exists)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', common_1.HttpStatus.NOT_FOUND);
            if (dto.isPrimary)
                await tx.branch.updateMany({ where: { businessId, isPrimary: true, id: { not: branchId } }, data: { isPrimary: false } });
            const branch = await tx.branch.update({ where: { id: branchId }, data: dto, select: branchSelect });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), eventType: 'branch.updated', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
            return branch;
        });
    }
    async remove(businessId, branchId) {
        await this.tenantDb.forTenant(businessId, async (tx) => {
            const branch = await tx.branch.findFirst({ where: { id: branchId, businessId, deletedAt: null }, select: { isPrimary: true } });
            if (!branch)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', common_1.HttpStatus.NOT_FOUND);
            if (branch.isPrimary)
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Primary branch cannot be deleted', common_1.HttpStatus.CONFLICT);
            await tx.branch.update({ where: { id: branchId }, data: { deletedAt: new Date(), isActive: false } });
            await tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), eventType: 'branch.deleted', businessId, branchId, aggregateId: branchId, payload: { branchId } } });
        });
    }
};
exports.BranchesService = BranchesService;
exports.BranchesService = BranchesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [tenant_prisma_service_1.TenantPrismaService])
], BranchesService);
//# sourceMappingURL=branches.service.js.map