export function normalizeBusinessCategory(category = '') {
  return String(category || '').trim().toUpperCase();
}

export function isRestroCafeCategory(category = '') {
  const norm = normalizeBusinessCategory(category);
  return norm === 'RESTRO_CAFE' || /^RESTRO[_ -]?CAF[EÉ]$/.test(norm);
}

export function isRestroHotelCategory(category = '') {
  const norm = normalizeBusinessCategory(category);
  return norm === 'RESTRO_HOTEL' || /^RESTRO[_ -]?HOTEL$/.test(norm);
}

export function isFoodDiningCategory(category = '') {
  const norm = normalizeBusinessCategory(category);
  return (
    isRestroCafeCategory(norm) ||
    isRestroHotelCategory(norm) ||
    norm === 'CAFE' ||
    norm === 'RESTAURANT' ||
    norm.includes('CAFE') ||
    norm.includes('CAFÉ') ||
    norm.includes('COFFEE') ||
    norm.includes('BAKERY') ||
    norm.includes('REST') ||
    norm.includes('DINE') ||
    norm.includes('FOOD') ||
    norm.includes('FNB') ||
    norm.includes('BAR')
  );
}

export function isHotelStayCategory(category = '') {
  const norm = normalizeBusinessCategory(category);
  if (isRestroHotelCategory(norm) || isRestroCafeCategory(norm)) return false;
  return (
    norm === 'HOTEL' ||
    norm === 'STAY' ||
    norm.includes('HOTEL') ||
    norm.includes('STAY') ||
    norm.includes('RESORT') ||
    norm.includes('LODGE')
  );
}

export function isHybridFoodDiningCategory(category = '') {
  const norm = normalizeBusinessCategory(category);
  return isRestroCafeCategory(norm) || isRestroHotelCategory(norm) || norm === 'RESTAURANT';
}

const PURE_CAFE_CATEGORY_PRESETS = [
  {
    name: 'Hot Coffees & Espresso',
    code: 'CAT-COFF',
    icon: '☕',
    desc: 'Freshly brewed Espresso, Cappuccino, Cafe Latte, Americano & Filter Coffee',
  },
  {
    name: 'Cold Coffee & Frappes',
    code: 'CAT-COLD',
    icon: '🧋',
    desc: 'Iced Latte, Classic Cold Coffee, Mocha Frappe & Cold Brews',
  },
  {
    name: 'Artisan Bakery & Croissants',
    code: 'CAT-BAKE',
    icon: '🥐',
    desc: 'Butter Croissants, Muffins, Garlic Bread, Bagels & Sourdough Toast',
  },
  {
    name: 'Sandwiches & Café Bites',
    code: 'CAT-SAND',
    icon: '🥪',
    desc: 'Grilled Club Sandwiches, Panini, Wraps, Fries & Savory Snacks',
  },
  {
    name: 'Desserts & Pastries',
    code: 'CAT-DSRT',
    icon: '🍰',
    desc: 'Walnut Brownie, Cheesecake, Tiramisu, Waffles & Chocolate Truffle',
  },
  {
    name: 'Specialty Teas & Matcha',
    code: 'CAT-TEAS',
    icon: '🍵',
    desc: 'Masala Chai, Iced Peach Tea, Ceremonial Matcha & Herbal Infusions',
  },
];

const RESTAURANT_DINING_CATEGORY_PRESETS = [
  {
    name: 'Starters & Appetizers',
    code: 'CAT-STRT',
    icon: '🥗',
    desc: 'Crispy Starters, Paneer Tikka, Kebabs, Bruschetta, Soups & Small Plates',
  },
  {
    name: 'Main Course & Curries',
    code: 'CAT-MAIN',
    icon: '🍛',
    desc: 'Signature Indian & Continental Curries, Gravies, Steaks & Chef Specials',
  },
  {
    name: 'Biryani, Rice & Breads',
    code: 'CAT-BRYN',
    icon: '🍚',
    desc: 'Dum Biryani, Fried Rice, Butter Naan, Tandoori Roti & Stuffed Parathas',
  },
  {
    name: 'Pizzas, Pastas & Burgers',
    code: 'CAT-PIZA',
    icon: '🍕',
    desc: 'Wood-Fired Pizzas, Creamy Pastas, Gourmet Burgers & Loaded Fries',
  },
  {
    name: 'Combos, Thalis & Platters',
    code: 'CAT-CMBO',
    icon: '🍽️',
    desc: 'Value Meal Combos, Sharing Platters & Executive Dining Thalis',
  },
  {
    name: 'Mocktails & Thick Shakes',
    code: 'CAT-MOCK',
    icon: '🍹',
    desc: 'Virgin Mojitos, Berry Smoothies, Thick Shakes & Signature Craft Coolers',
  },
];

export const PURE_CAFE_ITEM_TYPES = ['Beverage', 'Food / Prepared Dish', 'Bakery', 'Snacks', 'Dessert'];
export const HYBRID_RESTRO_ITEM_TYPES = [
  'Beverage',
  'Starter / Appetizer',
  'Main Course',
  'Food / Prepared Dish',
  'Bakery',
  'Snacks',
  'Dessert',
  'Combo Meal',
];

export function getFoodCategoryPresets(category = 'CAFE') {
  return isHybridFoodDiningCategory(category)
    ? [...PURE_CAFE_CATEGORY_PRESETS, ...RESTAURANT_DINING_CATEGORY_PRESETS]
    : PURE_CAFE_CATEGORY_PRESETS;
}

export function getFoodItemTypes(category = 'CAFE') {
  return isHybridFoodDiningCategory(category) ? HYBRID_RESTRO_ITEM_TYPES : PURE_CAFE_ITEM_TYPES;
}

export function getFoodPanelBrand(category = 'CAFE') {
  if (isRestroCafeCategory(category)) {
    return {
      category: 'RESTRO_CAFE',
      isRestroCafe: true,
      isRestroHotel: false,
      brandName: 'Restro Café',
      brandLower: 'restro café',
      panelTitle: 'Restro Café Business Panel',
      ownerPanelLabel: 'Restro Café Owner Panel',
      shortLabel: 'Restro Café',
      badge: '☕ Restro Café Panel',
      dashboardTitle: 'Restro Café Control Dashboard',
      controlPanelLabel: 'Restro Café Control Panel',
      defaultBusinessName: 'My Restro Café',
      storefrontLabel: 'My Restro Café Storefront',
      profileLabel: 'My Restro Café Profile',
    };
  }
  if (isRestroHotelCategory(category)) {
    return {
      category: 'RESTRO_HOTEL',
      isRestroCafe: false,
      isRestroHotel: true,
      brandName: 'Restro Hotel',
      brandLower: 'restro hotel',
      panelTitle: 'Restro Hotel Business Panel',
      ownerPanelLabel: 'Restro Hotel Owner Panel',
      shortLabel: 'Restro Hotel',
      badge: '🍽️ Restro Hotel Panel',
      dashboardTitle: 'Restro Hotel Control Dashboard',
      controlPanelLabel: 'Restro Hotel Control Panel',
      defaultBusinessName: 'My Restro Hotel',
      storefrontLabel: 'My Restro Hotel Storefront',
      profileLabel: 'My Restro Hotel Profile',
    };
  }
  const norm = normalizeBusinessCategory(category);
  const isRestaurant = norm === 'RESTAURANT' || (norm.includes('REST') && !norm.includes('CAFE') && !norm.includes('CAFÉ'));
  return {
    category: isRestaurant ? 'RESTAURANT' : 'CAFE',
    isRestroCafe: false,
    isRestroHotel: false,
    brandName: isRestaurant ? 'Restaurant' : 'Café',
    brandLower: isRestaurant ? 'restaurant' : 'café',
    panelTitle: isRestaurant ? 'Café & Restaurant Panel' : 'Café Business Panel',
    ownerPanelLabel: isRestaurant ? 'Restaurant Owner Panel' : 'Café Owner Panel',
    shortLabel: isRestaurant ? 'Restaurant' : 'Café',
    badge: isRestaurant ? '🍽️ Restaurant Panel' : '☕ Café Panel',
    dashboardTitle: isRestaurant ? 'Restaurant Control Dashboard' : 'Café Control Dashboard',
    controlPanelLabel: isRestaurant ? 'Restaurant Control Panel' : 'Cafe Control Panel',
    defaultBusinessName: isRestaurant ? 'My Restaurant' : 'My Café',
    storefrontLabel: isRestaurant ? 'My Restaurant Storefront' : 'My Café Storefront',
    profileLabel: isRestaurant ? 'My Restaurant Profile' : 'My Café Profile',
  };
}

/**
 * Replaces "Café" / "Cafe" phrasing dynamically for Restro Café and Restro Hotel panels
 * while preserving exact existing strings for standard Café accounts.
 */
export function brandFoodPanelText(text, category) {
  if (typeof text !== 'string' || !text) return text;
  if (isRestroCafeCategory(category)) {
    return text
      .replace(/Restro Caf[ée]/gi, 'Restro Café')
      .replace(/Café/g, 'Restro Café')
      .replace(/Cafe/g, 'Restro Café')
      .replace(/café/g, 'restro café')
      .replace(/cafe/g, 'restro café');
  }
  if (isRestroHotelCategory(category)) {
    return text
      .replace(/Restro Hotel/gi, 'Restro Hotel')
      .replace(/Café/g, 'Restro Hotel')
      .replace(/Cafe/g, 'Restro Hotel')
      .replace(/café/g, 'restro hotel')
      .replace(/cafe/g, 'restro hotel');
  }
  return text;
}
