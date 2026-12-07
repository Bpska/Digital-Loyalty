import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { MenuDetailsDto } from './dto/menu-details.dto';
import { publicNutrition } from './menu-nutrition';
import { customerMenuDetails } from '../restaurant/menu-item-details';

const nutrition = { basis: 'PER_SERVING', nutrients: [{ key: 'protein', amount: 6.25, unit: 'g' }, { key: 'transFat', amount: 0, unit: 'g' }, { key: 'vitamins', name: 'Vitamin C', amount: 12, unit: 'mg' }] };
describe('owner nutrition data', () => {
  it('validates nested nutrition and preserves it through the whitelist', async () => {
    const dto = plainToInstance(MenuDetailsDto, { nutrition });
    expect(await validate(dto, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);
    expect(dto.nutrition?.nutrients).toHaveLength(3);
    expect(publicNutrition(dto.nutrition)?.nutrients[1]).toMatchObject({ key: 'transFat', amount: 0 });
  });
  it.each([
    { key: 'protein', amount: -1, unit: 'g' }, { key: 'protein', amount: '6', unit: 'g' },
    { key: 'protein', amount: 1, unit: '' }, { key: 'unsupported', amount: 1, unit: 'g' },
    { key: 'vitamins', amount: 1, unit: 'mg' }, { key: 'sugar', amount: 1.23456, unit: 'g' },
  ])('rejects invalid selected nutrient %p', async entry => {
    const dto = plainToInstance(MenuDetailsDto, { nutrition: { basis: 'PER_SERVING', nutrients: [entry] } });
    expect((await validate(dto)).length).toBeGreaterThan(0);
  });
  it('rejects duplicate nutrients but supports named vitamins and minerals', async () => {
    const dto = plainToInstance(MenuDetailsDto, { nutrition: { ...nutrition, nutrients: [nutrition.nutrients[0], nutrition.nutrients[0]] } });
    expect((await validate(dto)).length).toBeGreaterThan(0);
    const valid = plainToInstance(MenuDetailsDto, { nutrition: { ...nutrition, nutrients: [{ key: 'vitamins', name: 'Vitamin C', amount: 1, unit: 'mg' }, { key: 'vitamins', name: 'Vitamin D', amount: 5, unit: 'µg' }] } });
    expect(await validate(valid)).toHaveLength(0);
  });
  it('publishes only selected complete values to the customer menu', () => {
    expect(customerMenuDetails({ nutrition }, {}).nutrition?.nutrients.map(row => row.key)).toEqual(['protein', 'transFat', 'vitamins']);
    expect(publicNutrition(undefined)).toBeNull();
    expect(publicNutrition({ basis: 'PER_100_G', nutrients: [] })).toBeNull();
    expect(publicNutrition({ basis: 'PER_SERVING', nutrients: [{ key: 'sugar', amount: null, unit: 'g' }] })).toBeNull();
  });
});
