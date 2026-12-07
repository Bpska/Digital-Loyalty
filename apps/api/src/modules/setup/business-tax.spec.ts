jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { validate } from 'class-validator';
import { BusinessTaxDto } from './dto/business-tax.dto';
import { SetupService } from './setup.service';

describe('business tax settings', () => {
  const dto: BusinessTaxDto = { registration: 'REGULAR', stateCode: '21', gstin: '21ABCDE1234F1Z5', defaultGstRate: 18, priceIncludesTax: false };
  function setup() {
    const tx = {
      businessTaxProfile: { findFirst: jest.fn().mockResolvedValue({ id: 'tax-profile', ...dto }), update: jest.fn(), create: jest.fn() },
      business: { findFirst: jest.fn().mockResolvedValue({ category: 'SALON' }), update: jest.fn() },
      businessIndustryPack: { findUnique: jest.fn().mockResolvedValue({ settings: { serviceTax: { defaultGstRate: 18, priceIncludesTax: false } } }), findUniqueOrThrow: jest.fn().mockResolvedValue({ settings: { existingFeature: true } }), update: jest.fn() },
      taxRate: { create: jest.fn().mockResolvedValue({ id: 'default-service-tax' }) },
      item: { updateMany: jest.fn() },
      hotelProperty: { updateMany: jest.fn() },
    };
    const db = { forTenant: jest.fn(async (_businessId, callback) => callback(tx)) };
    const service = new SetupService(db as any);
    jest.spyOn(service as any, 'ensureDefaults').mockResolvedValue({ pack: 'RETAIL' });
    return { tx, db, service };
  }
  it('saves the official profile and defaults atomically for only this business, preserving other settings', async () => {
    const { tx, db, service } = setup();
    await service.saveTaxSettings('business-a', dto);
    expect(db.forTenant.mock.calls.every(([businessId]) => businessId === 'business-a')).toBe(true);
    expect(tx.business.update).toHaveBeenCalledWith({ where: { id: 'business-a' }, data: { gstin: dto.gstin } });
    expect(tx.item.updateMany).toHaveBeenCalledWith({ where: { businessId: 'business-a', kind: 'SERVICE' }, data: { taxRateId: 'default-service-tax', priceIncludesTax: false } });
    expect(tx.businessIndustryPack.update.mock.calls[0][0].data.settings).toEqual({ existingFeature: true, serviceTax: { defaultGstRate: 18, priceIncludesTax: false, taxRateId: 'default-service-tax' } });
  });
  it('creates a missing tax profile and zeroes customer GST when unregistered', async () => {
    const { tx, service } = setup();
    tx.businessTaxProfile.findFirst.mockResolvedValue(null);
    await service.saveTaxSettings('business-a', { ...dto, registration: 'UNREGISTERED' });
    expect(tx.businessTaxProfile.create.mock.calls[0][0].data.gstin).toBeNull();
    expect(tx.taxRate.create.mock.calls[0][0].data).toMatchObject({ rate: 0, isExempt: true });
  });
  it('applies cafe defaults to menu items and recipes', async () => {
    const { tx, service } = setup();
    (service as any).ensureDefaults.mockResolvedValueOnce({ pack: 'CAFE' });
    await service.saveTaxSettings('cafe-a', dto);
    expect(tx.item.updateMany.mock.calls[0][0].where).toEqual({ businessId: 'cafe-a', kind: { in: ['GOODS', 'RECIPE', 'COMBO', 'SERVICE'] } });
  });
  it('updates hotel service defaults and the owned property GSTIN without changing accommodation slabs', async () => {
    const { tx, service } = setup();
    (service as any).ensureDefaults.mockResolvedValueOnce({ pack: 'HOTEL' });
    await service.saveTaxSettings('hotel-a', dto);
    expect(tx.item.updateMany.mock.calls[0][0].where).toEqual({ businessId: 'hotel-a', kind: { in: ['SERVICE', 'ROOM_CHARGE'] } });
    expect(tx.hotelProperty.updateMany).toHaveBeenCalledWith({ where: { businessId: 'hotel-a' }, data: { gstin: dto.gstin } });
  });
  it('rejects a GSTIN/state mismatch before writing', async () => {
    const { db, service } = setup();
    await expect(service.saveTaxSettings('business-a', { ...dto, stateCode: '29' })).rejects.toThrow('state code must match');
    expect(db.forTenant).not.toHaveBeenCalled();
  });
  it('rejects malformed GSTIN and invalid state', async () => {
    const { service } = setup();
    await expect(service.saveTaxSettings('business-a', { ...dto, gstin: 'NOTVALID12345678' })).rejects.toThrow('valid 15-character');
    await expect(service.saveTaxSettings('business-a', { ...dto, stateCode: '00' })).rejects.toThrow('valid GST state');
  });
  it.each([-1, 101, 18.123, '18'])('validates submitted GST rate %s on the DTO', async (rate) => {
    expect((await validate(Object.assign(new BusinessTaxDto(), dto, { defaultGstRate: rate }))).some((error) => error.property === 'defaultGstRate')).toBe(true);
  });
});
