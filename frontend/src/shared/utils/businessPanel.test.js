import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRestroCafeCategory,
  isRestroHotelCategory,
  isHotelStayCategory,
  isFoodDiningCategory,
  isHybridFoodDiningCategory,
  getFoodCategoryPresets,
  getFoodItemTypes,
  getFoodPanelBrand,
  brandFoodPanelText,
  isPairedRestroHotelAccounts,
  resolveBusinessPanelLogoUrl,
} from './businessPanel.js';

test('Restro Café and Restro Hotel resolve as food panels and never fall into Hotel PMS stays', () => {
  assert.equal(isRestroCafeCategory('RESTRO_CAFE'), true);
  assert.equal(isRestroHotelCategory('RESTRO_HOTEL'), true);
  assert.equal(isHotelStayCategory('RESTRO_HOTEL'), false);
  assert.equal(isHotelStayCategory('RESTRO_CAFE'), false);
  assert.equal(isHotelStayCategory('HOTEL'), true);
  assert.equal(isFoodDiningCategory('RESTRO_CAFE'), true);
  assert.equal(isFoodDiningCategory('RESTRO_HOTEL'), true);
  assert.equal(isHybridFoodDiningCategory('RESTRO_CAFE'), true);
  assert.equal(isHybridFoodDiningCategory('RESTRO_HOTEL'), true);
  assert.equal(isHybridFoodDiningCategory('CAFE'), false);
});

test('getFoodCategoryPresets and getFoodItemTypes include both café and restaurant presets for Restro Café and Restro Hotel', () => {
  const cafePresets = getFoodCategoryPresets('CAFE').map((item) => item.name);
  assert.ok(cafePresets.includes('Hot Coffees & Espresso'));
  assert.ok(!cafePresets.includes('Main Course & Curries'));

  const restroCafePresets = getFoodCategoryPresets('RESTRO_CAFE').map((item) => item.name);
  assert.ok(restroCafePresets.includes('Hot Coffees & Espresso'));
  assert.ok(restroCafePresets.includes('Starters & Appetizers'));
  assert.ok(restroCafePresets.includes('Main Course & Curries'));
  assert.ok(restroCafePresets.includes('Biryani, Rice & Breads'));
  assert.ok(restroCafePresets.includes('Pizzas, Pastas & Burgers'));

  const restroHotelPresets = getFoodCategoryPresets('RESTRO_HOTEL').map((item) => item.name);
  assert.ok(restroHotelPresets.includes('Main Course & Curries'));

  assert.ok(getFoodItemTypes('RESTRO_CAFE').includes('Main Course'));
  assert.ok(getFoodItemTypes('RESTRO_CAFE').includes('Beverage'));
  assert.ok(!getFoodItemTypes('CAFE').includes('Main Course'));
});

test('brandFoodPanelText renders Restro Café and Restro Hotel panels while keeping Café untouched', () => {
  assert.equal(getFoodPanelBrand('RESTRO_CAFE').panelTitle, 'Restro Café Business Panel');
  assert.equal(getFoodPanelBrand('RESTRO_CAFE').ownerPanelLabel, 'Restro Café Owner Panel');
  assert.equal(getFoodPanelBrand('RESTRO_HOTEL').panelTitle, 'Restro Hotel Business Panel');
  assert.equal(getFoodPanelBrand('RESTRO_HOTEL').ownerPanelLabel, 'Restro Hotel Owner Panel');

  assert.equal(
    brandFoodPanelText('Track sales, operations, inventory and grow your café business.', 'RESTRO_CAFE'),
    'Track sales, operations, inventory and grow your restro café business.',
  );
  assert.equal(brandFoodPanelText('Café Owner Panel', 'RESTRO_CAFE'), 'Restro Café Owner Panel');
  assert.equal(brandFoodPanelText('Café Menu Categories', 'RESTRO_HOTEL'), 'Restro Hotel Menu Categories');
  assert.equal(brandFoodPanelText('Café Owner Panel', 'CAFE'), 'Café Owner Panel');
});

test('isPairedRestroHotelAccounts detects linked Hotel + Restro Café dual owner panels', () => {
  const paired = [
    { id: 'b-hotel', category: 'HOTEL', name: 'Royal Palace' },
    { id: 'b-cafe', category: 'RESTRO_CAFE', name: 'Royal Palace' },
  ];
  assert.equal(isPairedRestroHotelAccounts(paired, null), true);
  assert.equal(isPairedRestroHotelAccounts(paired, { businessId: 'b-hotel' }), false);
  assert.equal(isPairedRestroHotelAccounts([{ id: 'b-hotel', category: 'HOTEL' }], null), false);
  assert.equal(
    isPairedRestroHotelAccounts(
      [
        { id: 'b-1', category: 'CAFE' },
        { id: 'b-2', category: 'SALON' },
      ],
      null,
    ),
    false,
  );
});

test('resolveBusinessPanelLogoUrl prioritizes explicit panel logo and resolves distinct logos per panel', () => {
  const hotelBranch = {
    metadata: {
      logoUrl: '/uploads/branches/hotel-logo.png',
      coverPhotos: ['/uploads/branches/hotel-cover.jpg'],
    },
  };
  const restroCafeBranch = {
    metadata: {
      logoUrl: '/uploads/branches/cafe-logo.png',
      cafePhotoUrl: '/uploads/branches/cafe-photo.jpg',
    },
  };

  assert.equal(
    resolveBusinessPanelLogoUrl({ primaryBranch: hotelBranch, category: 'HOTEL' }),
    '/uploads/branches/hotel-logo.png',
  );
  assert.equal(
    resolveBusinessPanelLogoUrl({ primaryBranch: restroCafeBranch, category: 'RESTRO_CAFE' }),
    '/uploads/branches/cafe-logo.png',
  );
  assert.equal(
    resolveBusinessPanelLogoUrl({
      primaryBranch: { metadata: { cafePhotoUrl: '/uploads/branches/cafe-only.jpg' } },
      category: 'RESTRO_CAFE',
    }),
    '/uploads/branches/cafe-only.jpg',
  );
  assert.equal(
    resolveBusinessPanelLogoUrl({
      primaryBranch: { metadata: { coverPhotos: ['/uploads/branches/promo.mp4', '/uploads/branches/hotel-front.jpg'] } },
      category: 'HOTEL',
    }),
    '/uploads/branches/hotel-front.jpg',
  );
  assert.equal(
    resolveBusinessPanelLogoUrl({
      primaryBranch: { metadata: {} },
      hotelStorefront: { profile: { coverImage: '/uploads/hotel/cover.jpg' } },
      category: 'HOTEL',
    }),
    '/uploads/hotel/cover.jpg',
  );
});
