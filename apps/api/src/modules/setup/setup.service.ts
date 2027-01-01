import { publicBranch } from '../branches/branch-privacy';
import { ensureRegisteredHotelProperty } from '../hotel/registered-hotel-property';
import { HttpStatus, Injectable } from '@nestjs/common';
import { IndustryPack, Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CompleteSetupDto } from './dto/complete-setup.dto';
import { packForCategory } from './industry-pack';
import type { BusinessTaxDto } from './dto/business-tax.dto';

const MAIN_BRANCH_CODE = 'MAIN';
const MAIN_LOCATION = 'Main Store';
const MAIN_TERMINAL = 'Counter 1';

const isFoodService = (pack: IndustryPack) => pack === 'RESTAURANT' || pack === 'CAFE';

@Injectable()
export class SetupService {
  constructor(private readonly db: TenantPrismaService) {}

  taxSettings(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const business = await tx.business.findFirst({ where: { id: businessId }, select: { category: true } });
      if (!business) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
      const pack = await tx.businessIndustryPack.findUnique({ where: { businessId_pack: { businessId, pack: packForCategory(business.category) } } });
      const settings = (pack?.settings || {}) as Record<string, any>;
      const profile = await this.currentTaxProfile(tx, businessId);
      return { ...profile, configured: Boolean(profile), registration: profile?.registration ?? 'UNREGISTERED', stateCode: profile?.stateCode ?? '', gstin: profile?.gstin ?? '', defaultGstRate: Number(settings.serviceTax?.defaultGstRate ?? 0), priceIncludesTax: settings.serviceTax?.priceIncludesTax ?? false };
    });
  }

  async saveTaxSettings(businessId: string, dto: BusinessTaxDto) {
    const gstin = dto.registration === 'UNREGISTERED' ? null : dto.gstin?.trim().toUpperCase() || null;
    const states = new Set(['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','26','27','29','30','31','32','33','34','35','36','37','38','97','99']);
    if (!states.has(dto.stateCode)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose a valid GST state code', HttpStatus.BAD_REQUEST);
    if (dto.registration !== 'UNREGISTERED' && (!gstin || !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a valid 15-character GSTIN', HttpStatus.BAD_REQUEST);
    }
    if (gstin && gstin.slice(0, 2) !== dto.stateCode) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'GSTIN state code must match the selected state', HttpStatus.BAD_REQUEST);
    await this.db.forTenant(businessId, async (tx) => {
      const { pack } = await this.ensureDefaults(tx, businessId);
      const existing = await this.currentTaxProfile(tx, businessId);
      const data = { gstin, registration: dto.registration, stateCode: dto.stateCode, defaultPlaceOfSupply: dto.stateCode };
      if (existing) await tx.businessTaxProfile.update({ where: { id: existing.id }, data });
      else await tx.businessTaxProfile.create({ data: { id: uuidv7(), businessId, ...data, effectiveFrom: new Date() } });
      await tx.business.update({ where: { id: businessId }, data: { gstin } });
      const currentPack = await tx.businessIndustryPack.findUniqueOrThrow({ where: { businessId_pack: { businessId, pack } } });
      const currentSettings = (currentPack.settings || {}) as Prisma.JsonObject;
      const rate = dto.registration === 'REGULAR' ? dto.defaultGstRate : 0;
      const taxRate = await tx.taxRate.create({ data: { id: uuidv7(), businessId, name: 'Business service GST', rate, isExempt: dto.registration !== 'REGULAR', effectiveFrom: new Date() } });
      const serviceTax = { defaultGstRate: rate, priceIncludesTax: dto.priceIncludesTax, taxRateId: taxRate.id };
      await tx.businessIndustryPack.update({ where: { businessId_pack: { businessId, pack } }, data: { settings: { ...currentSettings, serviceTax } } });
      // New sales use the business defaults; saved invoice lines retain their tax snapshots.
      const kind: Prisma.ItemWhereInput['kind'] = isFoodService(pack) ? { in: ['GOODS', 'RECIPE', 'COMBO', 'SERVICE'] } : pack === 'HOTEL' ? { in: ['SERVICE', 'ROOM_CHARGE'] } : 'SERVICE';
      await tx.item.updateMany({ where: { businessId, kind }, data: { taxRateId: taxRate.id, priceIncludesTax: dto.priceIncludesTax } });
      if (pack === 'HOTEL') await tx.hotelProperty.updateMany({ where: { businessId }, data: { gstin } });
    });
    return this.taxSettings(businessId);
  }

  /**
   * Idempotently creates what every module needs before it can work: primary branch,
   * base unit, sellable stock location, billing terminal and the industry pack for the
   * business category (plus a kitchen station for food service). Address and GST details
   * are filled in later by the setup wizard.
   */
  provisionDefaults(businessId: string, address?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const defaults = await this.ensureDefaults(tx, businessId);
      if (address?.trim()) {
        await tx.branch.update({ where: { id: defaults.branch.id }, data: { addressLine1: address.trim() } });
      }
      await ensureRegisteredHotelProperty(tx, businessId);
      return defaults;
    });
  }

  status(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const business = await tx.business.findFirst({ where: { id: businessId }, select: { id: true, name: true, category: true, gstin: true } });
      if (!business) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
      const pack = packForCategory(business.category);
      const branch = await tx.branch.findFirst({ where: { businessId, deletedAt: null }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] });
      const [taxProfile, terminal, location, packs, items, tables, stations] = await Promise.all([
        this.currentTaxProfile(tx, businessId),
        branch ? tx.billingTerminal.findFirst({ where: { businessId, branchId: branch.id, isActive: true }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, defaultLocationId: true, invoiceSeriesPrefix: true } }) : null,
        branch ? tx.stockLocation.findFirst({ where: { businessId, branchId: branch.id, isSellable: true }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } }) : null,
        tx.businessIndustryPack.findMany({ where: { businessId, enabled: true }, select: { pack: true } }),
        tx.item.count({ where: { businessId } }),
        branch ? tx.diningTable.count({ where: { businessId, branchId: branch.id, isActive: true } }) : 0,
        branch ? tx.kitchenStation.count({ where: { businessId, branchId: branch.id, isActive: true } }) : 0,
      ]);
      const steps = {
        branch: Boolean(branch && branch.addressLine1 && branch.city && branch.state && branch.postalCode),
        tax: Boolean(taxProfile),
        terminal: Boolean(terminal && location),
        tables: isFoodService(pack) ? tables > 0 : true,
        items: items > 0,
      };
      return {
        business: { id: business.id, name: business.name, category: business.category, pack },
        branch: publicBranch(branch),
        taxProfile,
        terminal,
        location,
        packs: packs.map((entry) => entry.pack),
        counts: { items, tables, stations },
        steps,
        // Items are recommended but not required to finish setup; the wizard links to the catalogue.
        completed: steps.branch && steps.tax && steps.terminal && steps.tables,
      };
    });
  }

  async complete(businessId: string, dto: CompleteSetupDto) {
    const gstin = dto.tax.registration === 'UNREGISTERED' ? null : dto.tax.gstin ?? null;
    if (dto.tax.registration !== 'UNREGISTERED' && !gstin) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'GSTIN is required for GST-registered businesses', HttpStatus.BAD_REQUEST);
    }
    if (gstin && gstin.slice(0, 2) !== dto.tax.stateCode) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'GSTIN state code does not match the selected state', HttpStatus.BAD_REQUEST);
    }

    await this.db.forTenant(businessId, async (tx) => {
      const { branch, pack } = await this.ensureDefaults(tx, businessId);
      await tx.branch.update({
        where: { id: branch.id },
        data: {
          name: dto.branch.name.trim(),
          addressLine1: dto.branch.addressLine1.trim(),
          addressLine2: dto.branch.addressLine2?.trim() || null,
          city: dto.branch.city.trim(),
          state: dto.branch.state.trim(),
          postalCode: dto.branch.postalCode.trim(),
          ...(dto.branch.phone === undefined ? {} : { phone: dto.branch.phone }),
          isPrimary: true,
          isActive: true,
        },
      });

      const existing = await this.currentTaxProfile(tx, businessId);
      const taxData = { stateCode: dto.tax.stateCode, defaultPlaceOfSupply: dto.tax.stateCode, registration: dto.tax.registration, gstin };
      if (existing) await tx.businessTaxProfile.update({ where: { id: existing.id }, data: taxData });
      else await tx.businessTaxProfile.create({ data: { id: uuidv7(), businessId, ...taxData, effectiveFrom: new Date() } });
      await tx.business.update({ where: { id: businessId }, data: { gstin } });

      if (pack === 'HOTEL') {
        await ensureRegisteredHotelProperty(tx, businessId);
        // Keep the registration-linked property in sync when onboarding saves its address.
        await tx.hotelProperty.updateMany({
          where: { id: businessId, businessId, branchId: branch.id },
          data: {
            addressLine1: dto.branch.addressLine1.trim(),
            addressLine2: dto.branch.addressLine2?.trim() || null,
            city: dto.branch.city.trim(),
            state: dto.branch.state.trim(),
            postalCode: dto.branch.postalCode.trim(),
            ...(dto.branch.phone === undefined ? {} : { contactPhone: dto.branch.phone }),
            gstin,
          },
        });
      }

      if (dto.invoicePrefix) {
        await tx.billingTerminal.updateMany({ where: { businessId, branchId: branch.id, name: MAIN_TERMINAL }, data: { invoiceSeriesPrefix: dto.invoicePrefix.trim().toUpperCase() } });
      }

      if (isFoodService(pack)) {
        for (const name of dto.stations?.length ? dto.stations : ['Kitchen']) {
          const normalized = name.trim();
          const station = await tx.kitchenStation.findFirst({ where: { businessId, branchId: branch.id, name: normalized } });
          if (!station) await tx.kitchenStation.create({ data: { id: uuidv7(), businessId, branchId: branch.id, name: normalized } });
        }
        if (dto.tables) {
          const area = dto.tables.area?.trim() || 'Main Hall';
          const capacity = dto.tables.capacity ?? 4;
          for (let number = 1; number <= dto.tables.count; number += 1) {
            const code = `T${number}`;
            await tx.diningTable.upsert({
              where: { businessId_branchId_code: { businessId, branchId: branch.id, code } },
              create: { id: uuidv7(), businessId, branchId: branch.id, code, name: `Table ${number}`, area, capacity },
              update: { isActive: true },
            });
          }
        }
      }

      await tx.outboxEvent.create({
        data: { id: uuidv7(), businessId, branchId: branch.id, eventType: 'business.setup.completed', aggregateId: businessId, payload: { branchId: branch.id, pack, tables: dto.tables?.count ?? 0 } },
      });
    });
    return this.status(businessId);
  }

  private currentTaxProfile(tx: Prisma.TransactionClient, businessId: string) {
    const now = new Date();
    return tx.businessTaxProfile.findFirst({
      where: { businessId, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] },
      orderBy: { effectiveFrom: 'desc' },
      select: { id: true, stateCode: true, registration: true, gstin: true, defaultPlaceOfSupply: true },
    });
  }

  private async ensureDefaults(tx: Prisma.TransactionClient, businessId: string) {
    const business = await tx.business.findFirst({ where: { id: businessId }, select: { category: true } });
    if (!business) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', HttpStatus.NOT_FOUND);
    const pack = packForCategory(business.category);

    let branch = await tx.branch.findFirst({ where: { businessId, deletedAt: null }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] });
    if (!branch) {
      branch = await tx.branch.create({
        data: { id: uuidv7(), businessId, name: 'Main Branch', code: MAIN_BRANCH_CODE, addressLine1: '', city: '', state: '', postalCode: '', isPrimary: true },
      });
    }

    await tx.businessIndustryPack.upsert({
      where: { businessId_pack: { businessId, pack } },
      create: { id: uuidv7(), businessId, pack, settings: isFoodService(pack) ? { tableService: true, kitchenRouting: true } : {} },
      update: { enabled: true },
    });
    await tx.unit.upsert({ where: { businessId_code: { businessId, code: 'PCS' } }, create: { id: uuidv7(), businessId, code: 'PCS', name: 'Piece', decimalPlaces: 0 }, update: {} });

    let location = await tx.stockLocation.findFirst({ where: { businessId, branchId: branch.id, isSellable: true } });
    if (!location) location = await tx.stockLocation.create({ data: { id: uuidv7(), businessId, branchId: branch.id, name: MAIN_LOCATION, kind: 'STORE', isSellable: true } });

    let terminal = await tx.billingTerminal.findFirst({ where: { businessId, branchId: branch.id, isActive: true } });
    if (!terminal) terminal = await tx.billingTerminal.create({ data: { id: uuidv7(), businessId, branchId: branch.id, defaultLocationId: location.id, name: MAIN_TERMINAL, invoiceSeriesPrefix: 'INV' } });

    if (isFoodService(pack)) {
      const station = await tx.kitchenStation.findFirst({ where: { businessId, branchId: branch.id } });
      if (!station) await tx.kitchenStation.create({ data: { id: uuidv7(), businessId, branchId: branch.id, name: 'Kitchen' } });
    }
    return { branch, location, terminal, pack };
  }
}
