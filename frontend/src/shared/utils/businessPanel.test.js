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
