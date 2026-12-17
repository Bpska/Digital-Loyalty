String normalizeBusinessCategory(String? category) => (category ?? '')
    .trim()
    .toUpperCase()
    .replaceAll('É', 'E')
    .replaceAll(RegExp(r'[\s_-]+'), '_');

/// Classifies the merchant's registered category, including legacy labels.
String? directoryCategoryFor(String? category) =>
    switch (normalizeBusinessCategory(category)) {
      'CAFE' ||
      'CAFES' ||
      'COFFEE' ||
      'COFFEE_SHOP' ||
      'BAKERY' ||
      'ROASTERY' ||
      'TEA' ||
      'TEA_SHOP' => 'cafe',
      'RESTAURANT' ||
      'RESTAURANTS' ||
      'RESTRO_CAFE' ||
      'RESTROCAFE' ||
      'RESTRO_HOTEL' ||
      'RESTROHOTEL' ||
      'DINING' ||
      'KITCHEN' ||
      'BISTRO' ||
      'FOOD' ||
      'EATERY' ||
      'DHABA' ||
      'CLOUD_KITCHEN' => 'restaurant',
      'HOTEL' ||
      'HOTELS' ||
      'STAY' ||
      'STAYS' ||
      'RESORT' ||
      'LODGE' ||
      'LODGING' ||
      'HOMESTAY' ||
      'HOSTEL' ||
      'GUESTHOUSE' ||
      'GUEST_HOUSE' ||
      'INN' ||
      'SUITES' ||
      'VILLA' ||
      'PALACE' => 'stay',
      'KIRANA' ||
      'GROCERY' ||
      'GROCERY_STORE' ||
      'GROCERY_&_KIRANA' ||
      'SUPERMARKET' ||
      'MART' => 'grocery',
      'PHARMACY' ||
      'PHARMACIES' ||
      'CHEMIST' ||
      'MEDICAL_STORE' ||
      'DRUGSTORE' => 'pharmacy',
      'CLINIC' ||
      'CLINICS' ||
      'HOSPITAL' ||
      'DOCTOR' ||
      'DENTAL' ||
      'DENTAL_CLINIC' ||
      'DIAGNOSTIC' => 'clinic',
      'SALON' ||
      'SALONS' ||
      'SPA' ||
      'BEAUTY' ||
      'BEAUTY_SALON' ||
      'HAIR_SALON' ||
      'GROOMING' ||
      'BARBERSHOP' => 'salon',
      'RIDE' || 'RIDES' || 'AUTO' || 'CAB' || 'TAXI' => 'ride',
      _ => null,
    };
