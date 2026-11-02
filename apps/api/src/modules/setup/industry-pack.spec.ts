import { packForCategory } from './industry-pack';

describe('packForCategory', () => {
  it.each([
    ['Restaurant', 'RESTAURANT'],
    ['Cafe', 'CAFE'],
    ['Bakery & Coffee', 'CAFE'],
    ['Hotel', 'HOTEL'],
    ['Homestay', 'HOTEL'],
    ['Pharmacy', 'PHARMACY'],
    ['Clinic', 'CLINIC'],
    ['Kirana', 'RETAIL'],
    ['Retail', 'RETAIL'],
    ['Custom', 'RETAIL'],
    ['', 'RETAIL'],
  ])('maps %p to %p', (category, pack) => {
    expect(packForCategory(category)).toBe(pack);
  });

  it('treats a missing category as retail', () => {
    expect(packForCategory(null)).toBe('RETAIL');
    expect(packForCategory(undefined)).toBe('RETAIL');
  });
});
