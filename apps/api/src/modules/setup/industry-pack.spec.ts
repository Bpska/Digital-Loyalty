import { isHotelStayCategory, packForCategory } from './industry-pack';

describe('packForCategory', () => {
  it('maps Restro Café to CAFE and Restro Hotel to RESTAURANT without misrouting to HOTEL', () => {
    expect(packForCategory('RESTRO_CAFE')).toBe('CAFE');
    expect(packForCategory('Restro Café')).toBe('CAFE');
    expect(packForCategory('RESTRO_HOTEL')).toBe('RESTAURANT');
    expect(packForCategory('Restro Hotel')).toBe('RESTAURANT');
    expect(packForCategory('HOTEL')).toBe('HOTEL');
    expect(packForCategory('CAFE')).toBe('CAFE');
    expect(packForCategory('RESTAURANT')).toBe('RESTAURANT');
  });

  it('distinguishes lodging hotels from Restro Café and Restro Hotel', () => {
    expect(isHotelStayCategory('HOTEL')).toBe(true);
    expect(isHotelStayCategory('Resort')).toBe(true);
    expect(isHotelStayCategory('RESTRO_CAFE')).toBe(false);
    expect(isHotelStayCategory('RESTRO_HOTEL')).toBe(false);
  });
});
