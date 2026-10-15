import { canPublishProperty, validateOccupancy } from './hotel-rules';

describe('hotel foundation rules', () => {
  test.each([[2, 1, 3, 2], [1, 0, 1, 1], [3, 2, 4, 2]])('accepts coherent occupancy', (adults, children, maximum, base) => {
    expect(validateOccupancy(adults, children, maximum, base)).toBe(true);
  });
  test.each([[2, 0, 3, 2], [2, 1, 3, 4], [0, 1, 1, 1]])('rejects incoherent occupancy', (adults, children, maximum, base) => {
    expect(validateOccupancy(adults, children, maximum, base)).toBe(false);
  });
  it('only publishes a complete property', () => {
    expect(canPublishProperty({ roomTypes: 1, ratePlans: 1, activePolicy: true, address: true })).toBe(true);
    expect(canPublishProperty({ roomTypes: 1, ratePlans: 0, activePolicy: true, address: true })).toBe(false);
  });
});
