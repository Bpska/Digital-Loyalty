import { customerMenuDetails } from './menu-item-details';

describe('customer menu owner details', () => {
  it('publishes owner-entered fields without changing the checkout price', () => {
    const result = customerMenuDetails({
      description: 'Saved description', servingSize: '180 ml', itemType: 'Hot drink',
      foodPreference: 'Vegan', ingredients: ['Coffee', 'Oat milk', 'Coffee'],
      customizations: ['Extra shot'], availableChannels: ['Dine-in'],
      sellingPrice: '150', discountedPrice: '120', image: '/uploads/coffee.png',
      gallery: ['/uploads/coffee.png', '/uploads/coffee-2.png'],
    }, { mrp: '160', brand: 'Saved brand', isVeg: true });
    expect(result).toMatchObject({ servingSize: '180 ml', unit: '180 ml',
      foodPreference: 'Vegan', itemType: 'Hot drink', ingredients: ['Coffee', 'Oat milk'],
      customizations: ['Extra shot'], availableChannels: ['Dine-in'],
      mrp: 160, sellingPrice: 150, discountedPrice: 120, brand: 'Saved brand',
      galleryImages: ['/uploads/coffee.png', '/uploads/coffee-2.png'] });
    expect(result).not.toHaveProperty('price');
  });

  it('does not manufacture ratings, portions, discounts or dietary claims', () => {
    const result = customerMenuDetails({}, { isVeg: null });
    expect(result).toMatchObject({ servingSize: '', mrp: null, sellingPrice: null,
      discountedPrice: null, dietaryTags: [], ingredients: [], foodPreference: '' });
    expect(result).not.toHaveProperty('rating');
  });

  it('includes switch benefits only after approval', () => {
    const item = { isSwitchEligible: true, switchApproved: false, switchPros: ['No palm oil'] };
    expect(customerMenuDetails({}, item).dietaryTags).toEqual([]);
    expect(customerMenuDetails({}, { ...item, switchApproved: true }).dietaryTags).toEqual(['No palm oil']);
  });

  it('ignores malformed arrays and invalid money values', () => {
    expect(customerMenuDetails({ ingredients: { internal: 'value' }, customizations: ['', null],
      discountedPrice: 'not a price' }, { mrp: -5 })).toMatchObject({ ingredients: [], customizations: [], mrp: null, discountedPrice: null });
  });
});
