import { HttpStatus, Injectable } from '@nestjs/common';
import { publicNutrition } from '../catalogue/menu-nutrition';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import type { BulkSwitchTemplateDto, UpdateProductSwitchDto } from './product-switch.dto';

export const SWITCH_CACHE_TTL_SECONDS = 300;
export const switchCacheKey = (productId: string) => `product:switch:${productId}`;

@Injectable()
export class ProductSwitchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantDb: TenantPrismaService,
    private readonly cache: RedisCacheService,
  ) {}

  private extractMediaAndPrice(item: any) {
    const primaryVariant = Array.isArray(item.variants) ? item.variants[0] : null;
    const attrs = (primaryVariant?.attributes && typeof primaryVariant.attributes === 'object'
      ? primaryVariant.attributes
      : {}) as Record<string, any>;
    const menu = (attrs.menu && typeof attrs.menu === 'object' ? attrs.menu : {}) as Record<string, any>;

    const thumbUrl = String(menu.image || menu.imageUrl || menu.photo || '').trim();
    const galleryImages: string[] = [];
    if (thumbUrl) galleryImages.push(thumbUrl);
    if (Array.isArray(menu.gallery)) {
      for (const g of menu.gallery) {
        const clean = typeof g === 'string' ? g.trim() : '';
        if (clean && !galleryImages.includes(clean)) galleryImages.push(clean);
      }
    }

    const priceEntry = Array.isArray(primaryVariant?.prices) ? primaryVariant.prices[0] : null;
    const rawPrice =
      menu.discountedPrice ??
      priceEntry?.price ??
      menu.sellingPrice ??
      item.mrp ??
      0;
    const rawMrp = item.mrp ?? menu.sellingPrice ?? rawPrice;

    return {
      thumbUrl,
      nutrition: publicNutrition(menu.nutrition),
      servingSize: String(menu.servingSize || '').trim(),
      galleryImages,
      price: Number(rawPrice) || 0,
      mrp: Number(rawMrp) || Number(rawPrice) || 0,
      description: String(menu.description || item.shortName || '').trim(),
      unit: item.baseUnit?.code || item.baseUnit?.name || String(menu.servingSize || 'unit'),
    };
  }

  private normalizeBulletList(list: string[] | undefined, fieldLabel: string): string[] {
    const cleaned = (Array.isArray(list) ? list : [])
      .map((s) => String(s || '').trim())
      .filter(Boolean);
    if (cleaned.length < 2 || cleaned.length > 5) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        `${fieldLabel} must contain between 2 and 5 items`,
        HttpStatus.BAD_REQUEST,
      );
    }
    return cleaned;
  }

  private toStringArray(json: Prisma.JsonValue | null | undefined): string[] {
    if (!Array.isArray(json)) return [];
    return json.map((v) => String(v || '').trim()).filter(Boolean);
  }

  async getProductSwitch(productId: string) {
    const cacheKey = switchCacheKey(productId);
    const cached = await this.cache.get<any>(cacheKey);
    if (cached) return cached;

    const item = await this.prisma.item.findFirst({
      where: { id: productId, isActive: true },
      include: {
        business: { select: { id: true, name: true, category: true } },
        category: { select: { id: true, name: true } },
        baseUnit: { select: { id: true, code: true, name: true } },
        variants: {
          take: 3,
          include: {
            prices: {
              where: { validTo: null, priceList: { isActive: true } },
              orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
              take: 3,
            },
          },
        },
        switchAlternatives: {
          orderBy: { sortOrder: 'asc' },
          include: {
            alternativeProduct: {
              include: {
                baseUnit: { select: { id: true, code: true, name: true } },
                variants: {
                  take: 1,
                  include: {
                    prices: {
                      where: { validTo: null, priceList: { isActive: true } },
                      orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', HttpStatus.NOT_FOUND);
    }

    const media = this.extractMediaAndPrice(item);
    const live = Boolean(item.isSwitchEligible && item.switchApproved);
    const switchStory = live
      ? {
          headline: item.switchHeadline || '',
          cons: this.toStringArray(item.switchCons),
          pros: this.toStringArray(item.switchPros),
        }
      : null;

    const alternatives = live
      ? item.switchAlternatives
          .map((rel) => rel.alternativeProduct)
          .filter((alt) => Boolean(alt && alt.isActive))
          .map((alt) => {
            const altMedia = this.extractMediaAndPrice(alt);
            return {
              id: alt.id,
              name: alt.name,
              thumbUrl: altMedia.thumbUrl,
              price: altMedia.price,
              mrp: altMedia.mrp,
              unit: altMedia.unit,
            };
          })
      : [];

    const payload = {
      product: {
        id: item.id,
        businessId: item.businessId,
        businessName: item.business?.name || '',
        categoryId: item.categoryId,
        categoryName: item.category?.name || 'Menu',
        name: item.name,
        description: media.description,
        thumbUrl: media.thumbUrl,
        galleryImages: media.galleryImages,
        nutrition: media.nutrition,
        servingSize: media.servingSize,
        price: media.price,
        mrp: media.mrp,
        unit: media.unit,
      },
      switchStory,
      alternatives,
    };

    await this.cache.set(cacheKey, payload, SWITCH_CACHE_TTL_SECONDS);
    return payload;
  }

  async getCategorySwitchItems(categoryId: string, page = 1, pageSize = 20) {
    const safePage = Math.max(1, page);
    const safeSize = Math.min(50, Math.max(1, pageSize));
    const where: Prisma.ItemWhereInput = {
      isActive: true,
      isSwitchEligible: true,
      switchApproved: true,
      ...(categoryId && categoryId.toLowerCase() !== 'all' ? { categoryId } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.item.count({ where }),
      this.prisma.item.findMany({
        where,
        include: {
          business: { select: { id: true, name: true, category: true } },
          category: { select: { id: true, name: true } },
          baseUnit: { select: { id: true, code: true, name: true } },
          variants: {
            take: 1,
            include: {
              prices: {
                where: { validTo: null, priceList: { isActive: true } },
                orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                take: 1,
              },
            },
          },
        },
        orderBy: [{ switchUpdatedAt: 'desc' }, { name: 'asc' }],
        skip: (safePage - 1) * safeSize,
        take: safeSize,
      }),
    ]);

    const items = rows.map((row) => {
      const media = this.extractMediaAndPrice(row);
      return {
        id: row.id,
        businessId: row.businessId,
        businessName: row.business?.name || '',
        categoryId: row.categoryId,
        categoryName: row.category?.name || 'Menu',
        name: row.name,
        thumbUrl: media.thumbUrl,
        price: media.price,
        mrp: media.mrp,
        unit: media.unit,
        switchHeadline: row.switchHeadline || '',
      };
    });

    return {
      items,
      page: safePage,
      pageSize: safeSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeSize)),
    };
  }

  async updateProductSwitch(
    businessId: string,
    actorId: string,
    requestId: string | undefined,
    productId: string,
    dto: UpdateProductSwitchDto,
  ) {
    const enabled = Boolean(dto.enabled);
    const headline = enabled ? String(dto.headline || '').trim() : null;
    let cons: string[] | null = null;
    let pros: string[] | null = null;
    const altIds = [...new Set((dto.alternativeProductIds || []).filter(Boolean))];

    if (enabled) {
      if (!headline || headline.length > 120) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'Switch headline is required and must be at most 120 characters',
          HttpStatus.BAD_REQUEST,
        );
      }
      cons = this.normalizeBulletList(dto.cons, 'What it has today (cons)');
      pros = this.normalizeBulletList(dto.pros, 'Why switch (pros)');
      if (altIds.includes(productId)) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'A product cannot list itself as a Switch alternative',
          HttpStatus.BAD_REQUEST,
        );
      }
      if (altIds.length > 15) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'Maximum 15 alternative products are allowed',
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    const result = await this.tenantDb.forTenant(businessId, async (tx) => {
      const item = await tx.item.findFirst({
        where: { id: productId, businessId },
        include: { business: { select: { switchAutoApprove: true } } },
      });
      if (!item) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', HttpStatus.NOT_FOUND);
      }

      if (enabled && altIds.length > 0) {
        const validAlts = await tx.item.findMany({
          where: { id: { in: altIds }, businessId },
          select: { id: true },
        });
        if (validAlts.length !== altIds.length) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'All alternative products must belong to your business',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      const autoApproved = Boolean(item.business?.switchAutoApprove);
      const nextApproved = enabled ? autoApproved : false;
      const now = new Date();

      const updated = await tx.item.update({
        where: { id: productId },
        data: {
          isSwitchEligible: enabled,
          switchApproved: nextApproved,
          switchRejectionReason: null,
          switchUpdatedBy: actorId,
          switchUpdatedAt: now,
          ...(enabled
            ? {
                switchHeadline: headline,
                switchCons: cons as Prisma.InputJsonValue,
                switchPros: pros as Prisma.InputJsonValue,
              }
            : {}),
        },
      });

      await tx.productSwitchAlternative.deleteMany({ where: { productId } });
      if (enabled && altIds.length > 0) {
        await tx.productSwitchAlternative.createMany({
          data: altIds.map((altId, index) => ({
            productId,
            alternativeProductId: altId,
            sortOrder: index,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId,
          actorId,
          action: 'PRODUCT_SWITCH_UPDATED',
          entityType: 'Item',
          entityId: productId,
          before: {
            isSwitchEligible: item.isSwitchEligible,
            switchApproved: item.switchApproved,
            switchHeadline: item.switchHeadline,
          } as Prisma.InputJsonValue,
          after: {
            isSwitchEligible: updated.isSwitchEligible,
            switchApproved: updated.switchApproved,
            switchHeadline: updated.switchHeadline,
            alternativeCount: enabled ? altIds.length : 0,
          } as Prisma.InputJsonValue,
          requestId: requestId || randomUUID(),
        },
      });

      return {
        productId: updated.id,
        enabled: updated.isSwitchEligible,
        approved: updated.switchApproved,
        autoApproved,
        status: !updated.isSwitchEligible ? 'OFF' : updated.switchApproved ? 'LIVE' : 'IN_REVIEW',
        switchStory: enabled ? { headline, cons, pros } : null,
        alternativeProductIds: enabled ? altIds : [],
      };
    });

    await this.cache.del(switchCacheKey(productId));
    return result;
  }

  async bulkSwitchTemplate(
    businessId: string,
    actorId: string,
    requestId: string | undefined,
    dto: BulkSwitchTemplateDto,
  ) {
    const headline = dto.headline.trim();
    const cons = this.normalizeBulletList(dto.cons, 'What it has today (cons)');
    const pros = this.normalizeBulletList(dto.pros, 'Why switch (pros)');
    const uniqueIds = [...new Set(dto.productIds)];

    const updatedIds = await this.tenantDb.forTenant(businessId, async (tx) => {
      const items = await tx.item.findMany({
        where: { id: { in: uniqueIds }, businessId },
        select: { id: true },
      });
      if (items.length !== uniqueIds.length) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'One or more selected products do not belong to your business',
          HttpStatus.BAD_REQUEST,
        );
      }

      const now = new Date();
      await tx.item.updateMany({
        where: { id: { in: uniqueIds }, businessId },
        data: {
          isSwitchEligible: true,
          switchHeadline: headline,
          switchCons: cons as Prisma.InputJsonValue,
          switchPros: pros as Prisma.InputJsonValue,
          // Per-product alternatives must still be configured individually before approval
          switchApproved: false,
          switchRejectionReason: null,
          switchUpdatedBy: actorId,
          switchUpdatedAt: now,
        },
      });

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId,
          actorId,
          action: 'PRODUCT_SWITCH_BULK_TEMPLATE',
          entityType: 'Item',
          entityId: uniqueIds[0] ?? null,
          after: { productIds: uniqueIds, headline, count: uniqueIds.length } as Prisma.InputJsonValue,
          requestId: requestId || randomUUID(),
        },
      });

      return uniqueIds;
    });

    await Promise.all(updatedIds.map((id) => this.cache.del(switchCacheKey(id))));
    return {
      updatedCount: updatedIds.length,
      productIds: updatedIds,
      switchApproved: false,
    };
  }

  async listPending() {
    const rows = await this.prisma.item.findMany({
      where: { isSwitchEligible: true, switchApproved: false, isActive: true },
      include: {
        business: { select: { id: true, name: true, category: true, switchAutoApprove: true } },
        category: { select: { id: true, name: true } },
        baseUnit: { select: { id: true, code: true, name: true } },
        variants: {
          take: 1,
          include: {
            prices: {
              where: { validTo: null, priceList: { isActive: true } },
              orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
              take: 1,
            },
          },
        },
        switchAlternatives: {
          orderBy: { sortOrder: 'asc' },
          include: {
            alternativeProduct: {
              include: {
                baseUnit: { select: { id: true, code: true, name: true } },
                variants: { take: 1, include: { prices: { take: 1 } } },
              },
            },
          },
        },
      },
      orderBy: [{ switchUpdatedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 100,
    });

    return rows.map((row) => {
      const media = this.extractMediaAndPrice(row);
      return {
        id: row.id,
        name: row.name,
        thumbUrl: media.thumbUrl,
        price: media.price,
        mrp: media.mrp,
        unit: media.unit,
        business: {
          id: row.business.id,
          name: row.business.name,
          vertical: row.business.category || 'GENERAL',
          switchAutoApprove: row.business.switchAutoApprove,
        },
        categoryName: row.category?.name || 'Menu',
        headline: row.switchHeadline || '',
        cons: this.toStringArray(row.switchCons),
        pros: this.toStringArray(row.switchPros),
        submittedAt: (row.switchUpdatedAt || row.updatedAt).toISOString(),
        alternatives: row.switchAlternatives.map((rel) => {
          const alt = rel.alternativeProduct;
          const altMedia = this.extractMediaAndPrice(alt);
          return {
            id: alt.id,
            name: alt.name,
            thumbUrl: altMedia.thumbUrl,
            price: altMedia.price,
            mrp: altMedia.mrp,
            unit: altMedia.unit,
          };
        }),
      };
    });
  }

  async approve(actorId: string, requestId: string | undefined, productId: string) {
    const existing = await this.prisma.item.findUnique({ where: { id: productId } });
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', HttpStatus.NOT_FOUND);
    }

    const updated = await this.prisma.item.update({
      where: { id: productId },
      data: {
        isSwitchEligible: true,
        switchApproved: true,
        switchRejectionReason: null,
        switchUpdatedBy: actorId,
        switchUpdatedAt: new Date(),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: existing.businessId,
        actorId,
        action: 'PRODUCT_SWITCH_APPROVED',
        entityType: 'Item',
        entityId: productId,
        requestId: requestId || randomUUID(),
      },
    });

    await this.cache.del(switchCacheKey(productId));
    return { id: updated.id, approved: true };
  }

  async reject(actorId: string, requestId: string | undefined, productId: string, reason?: string) {
    const existing = await this.prisma.item.findUnique({ where: { id: productId } });
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', HttpStatus.NOT_FOUND);
    }

    const cleanReason = reason?.trim() || 'Rejected by moderator';
    const updated = await this.prisma.item.update({
      where: { id: productId },
      data: {
        isSwitchEligible: false,
        switchApproved: false,
        switchRejectionReason: cleanReason,
        switchUpdatedBy: actorId,
        switchUpdatedAt: new Date(),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: existing.businessId,
        actorId,
        action: 'PRODUCT_SWITCH_REJECTED',
        entityType: 'Item',
        entityId: productId,
        after: { reason: cleanReason } as Prisma.InputJsonValue,
        requestId: requestId || randomUUID(),
      },
    });

    await this.cache.del(switchCacheKey(productId));
    return { id: updated.id, approved: false, reason: cleanReason };
  }

  async toggleBusinessAutoApprove(
    actorId: string,
    requestId: string | undefined,
    businessId: string,
    enabled: boolean,
  ) {
    const existing = await this.prisma.business.findUnique({ where: { id: businessId } });
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
    }

    const updated = await this.prisma.business.update({
      where: { id: businessId },
      data: { switchAutoApprove: enabled },
      select: { id: true, name: true, switchAutoApprove: true },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId,
        actorId,
        action: 'BUSINESS_SWITCH_AUTO_APPROVE_UPDATED',
        entityType: 'Business',
        entityId: businessId,
        before: { switchAutoApprove: existing.switchAutoApprove } as Prisma.InputJsonValue,
        after: { switchAutoApprove: updated.switchAutoApprove } as Prisma.InputJsonValue,
        requestId: requestId || randomUUID(),
      },
    });

    return updated;
  }
}
