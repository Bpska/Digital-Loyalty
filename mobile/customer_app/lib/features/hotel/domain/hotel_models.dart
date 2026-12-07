final class HotelHourlyConfig {
  const HotelHourlyConfig({
    required this.hours,
    required this.tariffRate,
    this.enabled = true,
    this.title = '',
  });

  final int hours;
  final double tariffRate;
  final bool enabled;
  final String title;

  factory HotelHourlyConfig.fromJson(Map<String, dynamic> json) {
    final hrs = (json['packHours'] ?? json['hours'] as num?)?.toInt() ?? 3;
    final rate = (json['tariffRate'] ?? json['rate'] as num?)?.toDouble() ?? 999.0;
    return HotelHourlyConfig(
      hours: hrs,
      tariffRate: rate,
      enabled: json['enabled'] as bool? ?? true,
      title: json['title']?.toString() ?? '$hrs Hours Flexi Stay',
    );
  }

  Map<String, dynamic> toJson() => {
    'packHours': hours,
    'tariffRate': tariffRate,
    'enabled': enabled,
    'title': title,
  };
}

final class HotelProperty {
  const HotelProperty({
    required this.id,
    required this.name,
    required this.city,
    required this.address,
    this.tagline = '',
    this.description = '',
    this.starRating = 4.5,
    this.reviewScore = 4.8,
    this.reviewCount = 328,
    this.startingPrice = 3247.0,
    this.heroImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    this.images = const [],
    this.amenities = const ['Free High-Speed Wi-Fi', 'Infinity Pool', 'Spa & Wellness', 'Complimentary Breakfast', '24/7 Room Dining'],
    this.policies = const ['Check-in: 2:00 PM', 'Check-out: 11:00 AM', 'Free cancellation up to 48 hrs before arrival'],
    this.hourlyStayAvailable = true,
    this.hourlyRate = 999.0,
    this.hourlyPackHours = 3,
    this.checkInTime = '12:00 PM',
    this.checkOutTime = '11:00 AM',
    this.coupleFriendly = true,
    this.localIdAccepted = true,
    this.cancellationPolicy = 'Free cancellation up to 24 hours before check-in',
    this.houseRules = const [
      'Valid Government ID required at check-in for all adult guests',
      'Couples welcome with valid ID proof (Local & Outstation IDs accepted)',
      'Early check-in and late check-out subject to availability',
      'Visitors allowed in lobby area from 9:00 AM to 8:00 PM',
    ],
    this.roomTypes = const [],
    this.hourlyStayConfigs = const [],
    this.highlights = const [
      'Top Rated Location',
      'Prompt Room Service',
      'Sanitized & Clean Stays',
      'Express Check-In',
    ],
    this.phone,
    this.email,
  });

  final String id;
  final String name;
  final String city;
  final String address;
  final String tagline;
  final String description;
  final double starRating;
  final double reviewScore;
  final int reviewCount;
  final double startingPrice;
  final String heroImage;
  final List<String> images;
  final List<String> amenities;
  final List<String> policies;
  final bool hourlyStayAvailable;
  final double hourlyRate;
  final int hourlyPackHours;
  final String checkInTime;
  final String checkOutTime;
  final bool coupleFriendly;
  final bool localIdAccepted;
  final String cancellationPolicy;
  final List<String> houseRules;
  final List<HotelRoomType> roomTypes;
  final List<HotelHourlyConfig> hourlyStayConfigs;
  final List<String> highlights;
  final String? phone;
  final String? email;

  factory HotelProperty.fromJson(Map<String, dynamic> json) {
    final hourlyConfigsRaw = json['hourlyStayConfigs'] as List<dynamic>?;
    final hourlyList = (hourlyConfigsRaw ?? []).map((e) {
      if (e is Map<String, dynamic>) return HotelHourlyConfig.fromJson(e);
      if (e is Map) return HotelHourlyConfig.fromJson(Map<String, dynamic>.from(e));
      return null;
    }).whereType<HotelHourlyConfig>().toList();

    final hourlyAvailable = hourlyList.isNotEmpty
        ? hourlyList.any((c) => c.enabled)
        : (json['hourlyStayAvailable'] as bool? ?? true);
    final hourlyRateVal = hourlyList.isNotEmpty
        ? hourlyList.first.tariffRate
        : ((json['hourlyRate'] as num?)?.toDouble() ?? 999.0);
    final packHoursVal = hourlyList.isNotEmpty
        ? hourlyList.first.hours
        : ((json['hourlyPackHours'] as num?)?.toInt() ?? 3);

    final storefront = json['storefrontProfile'] as Map<String, dynamic>?;
    final hero = storefront?['coverImage']?.toString() ??
        json['coverImage']?.toString() ??
        json['heroImage']?.toString() ??
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

    // Collect gallery images
    final imageList = <String>[];
    if (hero.isNotEmpty) imageList.add(hero);
    if (storefront?['galleryUrls'] is List) {
      for (final u in storefront!['galleryUrls'] as List) {
        if (u != null && u.toString().isNotEmpty && !imageList.contains(u.toString())) {
          imageList.add(u.toString());
        }
      }
    }
    if (json['mediaAssets'] is List) {
      for (final m in json['mediaAssets'] as List) {
        final u = m['url']?.toString();
        if (u != null && u.isNotEmpty && !imageList.contains(u)) {
          imageList.add(u);
        }
      }
    }
    if (json['images'] is List) {
      for (final u in json['images'] as List) {
        if (u != null && u.toString().isNotEmpty && !imageList.contains(u.toString())) {
          imageList.add(u.toString());
        }
      }
    }
    if (imageList.isEmpty && hero.isNotEmpty) {
      imageList.add(hero);
    }

    // Parse policies
    final rawPolicies = json['policies'];
    Map<String, dynamic>? firstPolicy;
    if (rawPolicies is List && rawPolicies.isNotEmpty && rawPolicies[0] is Map) {
      firstPolicy = Map<String, dynamic>.from(rawPolicies[0] as Map);
    } else if (rawPolicies is Map) {
      firstPolicy = Map<String, dynamic>.from(rawPolicies);
    }
    final checkIn = firstPolicy?['checkInTime']?.toString() ?? json['checkInTime']?.toString() ?? '12:00 PM';
    final checkOut = firstPolicy?['checkOutTime']?.toString() ?? json['checkOutTime']?.toString() ?? '11:00 AM';
    final coupleFriendly = firstPolicy?['coupleFriendly'] as bool? ?? json['coupleFriendly'] as bool? ?? true;
    final localIdAccepted = firstPolicy?['localIdAccepted'] as bool? ?? json['localIdAccepted'] as bool? ?? true;
    final cancelPol = firstPolicy?['cancellationPolicy']?.toString() ??
        json['cancellationPolicy']?.toString() ??
        'Free cancellation up to 24 hours before check-in.';
    final houseRules = (firstPolicy?['houseRules'] as List<dynamic>?)?.map((e) => e.toString()).toList() ??
        const [
          'Valid Government ID required at check-in for all adult guests',
          'Couples welcome with valid ID proof (Local & Outstation IDs accepted)',
          'Early check-in and late check-out subject to availability',
          'Visitors allowed in lobby area from 9:00 AM to 8:00 PM',
        ];

    // Parse room types
    final rawRooms = json['roomTypes'] as List<dynamic>? ?? [];
    final roomTypesList = rawRooms.map((r) {
      if (r is Map<String, dynamic>) return HotelRoomType.fromJson(r);
      if (r is Map) return HotelRoomType.fromJson(Map<String, dynamic>.from(r));
      return null;
    }).whereType<HotelRoomType>().toList();

    // Highlights
    final rawHighlights = (storefront?['highlights'] as List<dynamic>?)?.map((e) => e.toString()).toList();
    final highlightsList = (rawHighlights != null && rawHighlights.isNotEmpty)
        ? rawHighlights
        : const [
            'Top Rated Location',
            'Prompt Room Service',
            'Sanitized & Clean Stays',
            'Express Check-In',
          ];

    return HotelProperty(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? 'Luxury Stay',
      city: json['city'] as String? ?? 'Bengaluru',
      address: json['addressLine1'] as String? ?? json['address'] as String? ?? 'MG Road, City Center',
      tagline: storefront?['tagline']?.toString() ?? json['tagline'] as String? ?? '',
      description: storefront?['description']?.toString() ?? json['description'] as String? ?? '',
      starRating: (json['starRating'] as num?)?.toDouble() ?? 4.5,
      reviewScore: (json['reviewScore'] as num?)?.toDouble() ?? 4.8,
      reviewCount: (json['reviewCount'] as num?)?.toInt() ?? 120,
      startingPrice: (json['startingPrice'] as num?)?.toDouble() ?? 3247.0,
      heroImage: hero,
      images: imageList,
      amenities: (json['amenities'] as List<dynamic>?)?.map((e) {
            if (e is Map) {
              final amenityObj = e['amenity'];
              if (amenityObj is Map && amenityObj['name'] != null) {
                return amenityObj['name'].toString();
              }
              return (e['name'] ?? '').toString();
            }
            return e.toString();
          }).where((s) => s.isNotEmpty).toList() ??
          const ['Free High-Speed Wi-Fi', 'Infinity Pool', 'Complimentary Breakfast'],
      policies: (json['policies'] as List<dynamic>?)?.map((e) => e.toString()).toList() ??
          ['Check-in: $checkIn', 'Check-out: $checkOut', cancelPol],
      hourlyStayAvailable: hourlyAvailable,
      hourlyRate: hourlyRateVal,
      hourlyPackHours: packHoursVal,
      checkInTime: checkIn,
      checkOutTime: checkOut,
      coupleFriendly: coupleFriendly,
      localIdAccepted: localIdAccepted,
      cancellationPolicy: cancelPol,
      houseRules: houseRules,
      roomTypes: roomTypesList,
      hourlyStayConfigs: hourlyList,
      highlights: highlightsList,
      phone: json['phone']?.toString(),
      email: json['email']?.toString(),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'city': city,
    'address': address,
    'tagline': tagline,
    'description': description,
    'starRating': starRating,
    'reviewScore': reviewScore,
    'reviewCount': reviewCount,
    'startingPrice': startingPrice,
    'heroImage': heroImage,
    'images': images,
    'amenities': amenities,
    'policies': policies,
    'hourlyStayAvailable': hourlyStayAvailable,
    'hourlyRate': hourlyRate,
    'hourlyPackHours': hourlyPackHours,
    'checkInTime': checkInTime,
    'checkOutTime': checkOutTime,
    'coupleFriendly': coupleFriendly,
    'localIdAccepted': localIdAccepted,
    'cancellationPolicy': cancellationPolicy,
    'houseRules': houseRules,
    'roomTypes': roomTypes.map((r) => r.toJson()).toList(),
    'hourlyStayConfigs': hourlyStayConfigs.map((h) => h.toJson()).toList(),
    'highlights': highlights,
    if (phone != null) 'phone': phone,
    if (email != null) 'email': email,
  };
}

final class HotelOffer {
  const HotelOffer({
    required this.id,
    required this.code,
    required this.title,
    required this.discountPercent,
    required this.description,
    this.category = 'HOTEL',
    this.tag = 'DEAL',
    this.bankName,
    this.bannerGradient = const ['#7C2D12', '#DC2626'],
    this.terms = 'T&C Apply',
    this.propertyId,
    this.propertyName,
  });

  final String id;
  final String code;
  final String title;
  final double discountPercent;
  final String description;
  final String category; // 'HOTEL' | 'BANK'
  final String tag;
  final String? bankName;
  final List<String> bannerGradient;
  final String terms;
  final String? propertyId;
  final String? propertyName;

  factory HotelOffer.fromJson(Map<String, dynamic> json) {
    return HotelOffer(
      id: json['id']?.toString() ?? '',
      code: json['code']?.toString() ?? 'SAVE',
      title: json['title']?.toString() ?? 'Special Deal',
      discountPercent: (json['discountPercent'] as num?)?.toDouble() ?? 10.0,
      description: json['description']?.toString() ?? '',
      category: json['category']?.toString() ?? 'HOTEL',
      tag: json['tag']?.toString() ?? 'DEAL',
      bankName: json['bankName']?.toString(),
      bannerGradient: (json['bannerGradient'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const ['#7C2D12', '#DC2626'],
      terms: json['terms']?.toString() ?? 'T&C Apply',
      propertyId: json['propertyId']?.toString(),
      propertyName: json['propertyName']?.toString(),
    );
  }
}

final class HotelFlagship {
  const HotelFlagship({
    required this.id,
    required this.name,
    required this.brand,
    required this.logo,
    required this.subtitle,
    required this.bannerColor,
    required this.image,
    this.propertyCount = 12,
  });

  final String id;
  final String name;
  final String brand;
  final String logo;
  final String subtitle;
  final String bannerColor;
  final String image;
  final int propertyCount;

  factory HotelFlagship.fromJson(Map<String, dynamic> json) {
    return HotelFlagship(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      brand: json['brand']?.toString() ?? '',
      logo: json['logo']?.toString() ?? '',
      subtitle: json['subtitle']?.toString() ?? '',
      bannerColor: json['bannerColor']?.toString() ?? '#C62828',
      image: json['image']?.toString() ?? '',
      propertyCount: (json['propertyCount'] as num?)?.toInt() ?? 12,
    );
  }
}

final class HotelRoomType {
  const HotelRoomType({
    required this.id,
    required this.name,
    required this.description,
    this.maxAdults = 2,
    this.maxChildren = 1,
    this.maxOccupancy = 3,
    this.baseOccupancy = 2,
    this.bedType = '1 King Bed',
    this.roomSize = '380 sq ft',
    this.pricePerNight = 3247.0,
    this.image = 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    this.amenities = const ['City View', 'Air Conditioning', 'Bathtub', 'Balcony'],
  });

  final String id;
  final String name;
  final String description;
  final int maxAdults;
  final int maxChildren;
  final int maxOccupancy;
  final int baseOccupancy;
  final String bedType;
  final String roomSize;
  final double pricePerNight;
  final String image;
  final List<String> amenities;

  factory HotelRoomType.fromJson(Map<String, dynamic> json) {
    final photos = (json['mediaAssets'] as List<dynamic>? ?? [])
        .whereType<Map>()
        .where((item) => item['tag'] != 'VIDEO' && item['url'] != null)
        .toList();
    final covers = photos.where((item) => item['isCover'] == true);
    final photo = covers.isNotEmpty ? covers.first : (photos.isNotEmpty ? photos.first : null);
    return HotelRoomType(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? 'Deluxe Room',
      description: json['description'] as String? ?? '',
      maxAdults: (json['maxAdults'] as num?)?.toInt() ?? 2,
      maxChildren: (json['maxChildren'] as num?)?.toInt() ?? 1,
      maxOccupancy: (json['maxOccupancy'] as num?)?.toInt() ?? 3,
      baseOccupancy: (json['baseOccupancy'] as num?)?.toInt() ?? 2,
      bedType: json['bedType'] as String? ?? '1 King Bed',
      roomSize: json['roomSize'] as String? ?? '380 sq ft',
      pricePerNight: (json['pricePerNight'] as num?)?.toDouble() ?? 3247.0,
      image: json['image'] as String? ?? photo?['url']?.toString() ??
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      amenities: (json['amenities'] as List<dynamic>? ?? []).map((item) {
        if (item is Map) {
          final amenity = item['amenity'];
          return (amenity is Map ? amenity['name'] : item['name'])?.toString() ?? '';
        }
        return item.toString();
      }).where((name) => name.isNotEmpty).toList(),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    'description': description,
    'maxAdults': maxAdults,
    'maxChildren': maxChildren,
    'maxOccupancy': maxOccupancy,
    'baseOccupancy': baseOccupancy,
    'bedType': bedType,
    'roomSize': roomSize,
    'pricePerNight': pricePerNight,
    'image': image,
    'amenities': amenities,
  };
}

final class QuoteRoomItem {
  const QuoteRoomItem({
    required this.roomTypeId,
    required this.ratePlanId,
    this.count = 1,
    this.adults = 2,
    this.childAges = const [],
  });

  final String roomTypeId;
  final String ratePlanId;
  final int count;
  final int adults;
  final List<int> childAges;

  Map<String, dynamic> toJson() => {
    'roomTypeId': roomTypeId,
    'ratePlanId': ratePlanId,
    'count': count,
    'adults': adults,
    'childAges': childAges,
  };

  factory QuoteRoomItem.fromJson(Map<String, dynamic> json) => QuoteRoomItem(
    roomTypeId: json['roomTypeId'] as String? ?? '',
    ratePlanId: json['ratePlanId'] as String? ?? '',
    count: (json['count'] as num?)?.toInt() ?? 1,
    adults: (json['adults'] as num?)?.toInt() ?? 2,
    childAges: (json['childAges'] as List<dynamic>?)?.map((e) => (e as num).toInt()).toList() ?? const [],
  );
}

final class HotelQuote {
  const HotelQuote({
    required this.quoteId,
    required this.signature,
    required this.expiresAt,
    required this.grandTotal,
    required this.subtotal,
    required this.discountTotal,
    required this.taxTotal,
    required this.feeTotal,
    required this.paymentMode,
    required this.advancePercent,
    required this.advanceAmount,
    required this.balanceAtHotel,
    this.propertyId,
    this.propertyName,
  });

  final String quoteId;
  final String signature;
  final DateTime expiresAt;
  final double grandTotal;
  final double subtotal;
  final double discountTotal;
  final double taxTotal;
  final double feeTotal;
  final String paymentMode;
  final double advancePercent;
  final double advanceAmount;
  final double balanceAtHotel;
  final String? propertyId;
  final String? propertyName;

  factory HotelQuote.fromJson(Map<String, dynamic> json) {
    final payment = json['payment'] as Map<String, dynamic>? ?? {};
    final prop = json['property'] as Map<String, dynamic>? ?? {};
    return HotelQuote(
      quoteId: json['quoteId'] as String? ?? '',
      signature: json['signature'] as String? ?? '',
      expiresAt: DateTime.tryParse(json['expiresAt'] as String? ?? '') ??
          DateTime.now().add(const Duration(minutes: 15)),
      grandTotal: double.tryParse(json['grandTotal']?.toString() ?? '0') ?? 0.0,
      subtotal: double.tryParse(json['subtotal']?.toString() ?? '0') ?? 0.0,
      discountTotal: double.tryParse(json['discountTotal']?.toString() ?? '0') ?? 0.0,
      taxTotal: double.tryParse(json['taxTotal']?.toString() ?? '0') ?? 0.0,
      feeTotal: double.tryParse(json['feeTotal']?.toString() ?? '0') ?? 0.0,
      paymentMode: payment['mode'] as String? ?? 'PAY_AT_HOTEL',
      advancePercent: double.tryParse(payment['advancePercent']?.toString() ?? '0') ?? 0.0,
      advanceAmount: double.tryParse(payment['advanceAmount']?.toString() ?? '0') ?? 0.0,
      balanceAtHotel: double.tryParse(payment['balanceAtHotel']?.toString() ?? '0') ?? 0.0,
      propertyId: prop['id'] as String?,
      propertyName: prop['name'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'quoteId': quoteId,
    'signature': signature,
    'expiresAt': expiresAt.toIso8601String(),
    'grandTotal': grandTotal.toStringAsFixed(2),
    'subtotal': subtotal.toStringAsFixed(2),
    'discountTotal': discountTotal.toStringAsFixed(2),
    'taxTotal': taxTotal.toStringAsFixed(2),
    'feeTotal': feeTotal.toStringAsFixed(2),
    'payment': {
      'mode': paymentMode,
      'advancePercent': advancePercent.toStringAsFixed(2),
      'advanceAmount': advanceAmount.toStringAsFixed(2),
      'balanceAtHotel': balanceAtHotel.toStringAsFixed(2),
    },
    if (propertyId != null) 'property': {'id': propertyId, 'name': propertyName},
  };
}

final class HotelHold {
  const HotelHold({
    required this.holdId,
    required this.status,
    required this.expiresAt,
    required this.quoteId,
    required this.propertyId,
    required this.grandTotal,
  });

  final String holdId;
  final String status;
  final DateTime expiresAt;
  final String quoteId;
  final String propertyId;
  final double grandTotal;

  factory HotelHold.fromJson(Map<String, dynamic> json) {
    return HotelHold(
      holdId: json['holdId'] as String? ?? '',
      status: json['status'] as String? ?? 'ACTIVE',
      expiresAt: DateTime.tryParse(json['expiresAt'] as String? ?? '') ??
          DateTime.now().add(const Duration(minutes: 15)),
      quoteId: json['quoteId'] as String? ?? '',
      propertyId: json['propertyId'] as String? ?? '',
      grandTotal: double.tryParse(json['grandTotal']?.toString() ?? '0') ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() => {
    'holdId': holdId,
    'status': status,
    'expiresAt': expiresAt.toIso8601String(),
    'quoteId': quoteId,
    'propertyId': propertyId,
    'grandTotal': grandTotal.toStringAsFixed(2),
  };
}

final class HotelBooking {
  const HotelBooking({
    required this.id,
    required this.bookingNumber,
    required this.status,
    required this.paymentMode,
    required this.checkIn,
    required this.checkOut,
    required this.nightsCount,
    required this.guestName,
    required this.guestPhone,
    this.guestEmail,
    this.arrivalTime,
    this.specialRequests,
    required this.grandTotal,
    required this.advanceAmount,
    required this.balanceAmount,
    this.paidAmount = 0.0,
    this.propertyName = 'The Oberoi Grand',
    this.propertyCity = 'Bengaluru',
    this.propertyHeroImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    this.createdAt,
  });

  final String id;
  final String bookingNumber;
  final String status;
  final String paymentMode;
  final String checkIn;
  final String checkOut;
  final int nightsCount;
  final String guestName;
  final String guestPhone;
  final String? guestEmail;
  final String? arrivalTime;
  final String? specialRequests;
  final double grandTotal;
  final double advanceAmount;
  final double balanceAmount;
  final double paidAmount;
  final String propertyName;
  final String propertyCity;
  final String propertyHeroImage;
  final DateTime? createdAt;

  factory HotelBooking.fromJson(Map<String, dynamic> json) {
    final property = json['property'] as Map<String, dynamic>? ?? {};
    return HotelBooking(
      id: json['id'] as String? ?? '',
      bookingNumber: json['bookingNumber'] as String? ?? 'HTL-2026-UNKNOWN',
      status: json['status'] as String? ?? 'CONFIRMED',
      paymentMode: json['paymentMode'] as String? ?? 'PAY_AT_HOTEL',
      checkIn: json['checkIn'] as String? ?? '',
      checkOut: json['checkOut'] as String? ?? '',
      nightsCount: (json['nightsCount'] as num?)?.toInt() ?? 1,
      guestName: json['guestName'] as String? ?? '',
      guestPhone: json['guestPhone'] as String? ?? '',
      guestEmail: json['guestEmail'] as String?,
      arrivalTime: json['arrivalTime'] as String?,
      specialRequests: json['specialRequests'] as String?,
      grandTotal: double.tryParse(json['grandTotal']?.toString() ?? '0') ?? 0.0,
      advanceAmount: double.tryParse(json['advanceAmount']?.toString() ?? '0') ?? 0.0,
      balanceAmount: double.tryParse(json['balanceAmount']?.toString() ?? '0') ?? 0.0,
      paidAmount: double.tryParse(json['paidAmount']?.toString() ?? '0') ?? 0.0,
      propertyName: property['name'] as String? ?? 'Grand Heritage Resort',
      propertyCity: property['city'] as String? ?? 'Bengaluru',
      propertyHeroImage: property['heroImage'] as String? ??
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt'].toString()) : null,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'bookingNumber': bookingNumber,
    'status': status,
    'paymentMode': paymentMode,
    'checkIn': checkIn,
    'checkOut': checkOut,
    'nightsCount': nightsCount,
    'guestName': guestName,
    'guestPhone': guestPhone,
    'guestEmail': guestEmail,
    'arrivalTime': arrivalTime,
    'specialRequests': specialRequests,
    'grandTotal': grandTotal.toStringAsFixed(2),
    'advanceAmount': advanceAmount.toStringAsFixed(2),
    'balanceAmount': balanceAmount.toStringAsFixed(2),
    'paidAmount': paidAmount.toStringAsFixed(2),
    'property': {
      'name': propertyName,
      'city': propertyCity,
      'heroImage': propertyHeroImage,
    },
    'createdAt': createdAt?.toIso8601String(),
  };
}

final class PaymentOrder {
  const PaymentOrder({
    required this.paymentId,
    required this.orderId,
    required this.keyId,
    required this.amountPaise,
    required this.currency,
    required this.bookingId,
    required this.bookingNumber,
    this.prefillName,
    this.prefillEmail,
    this.prefillPhone,
  });

  final String paymentId;
  final String orderId;
  final String keyId;
  final int amountPaise;
  final String currency;
  final String bookingId;
  final String bookingNumber;
  final String? prefillName;
  final String? prefillEmail;
  final String? prefillPhone;

  factory PaymentOrder.fromJson(Map<String, dynamic> json) {
    final prefill = json['prefill'] as Map<String, dynamic>? ?? {};
    return PaymentOrder(
      paymentId: json['paymentId'] as String? ?? '',
      orderId: json['orderId'] as String? ?? '',
      keyId: json['keyId'] as String? ?? '',
      amountPaise: (json['amountPaise'] as num?)?.toInt() ?? 0,
      currency: json['currency'] as String? ?? 'INR',
      bookingId: json['bookingId'] as String? ?? '',
      bookingNumber: json['bookingNumber'] as String? ?? '',
      prefillName: prefill['name'] as String?,
      prefillEmail: prefill['email'] as String?,
      prefillPhone: prefill['contact'] as String?,
    );
  }
}

final class CancelBookingResult {
  const CancelBookingResult({
    required this.bookingId,
    required this.status,
    required this.penaltyAmount,
    required this.refundAmount,
    this.message = 'Booking cancelled successfully',
  });

  final String bookingId;
  final String status;
  final double penaltyAmount;
  final double refundAmount;
  final String message;

  factory CancelBookingResult.fromJson(Map<String, dynamic> json) {
    final cancellation = json['cancellation'] as Map<String, dynamic>? ?? {};
    final booking = json['booking'] as Map<String, dynamic>? ?? {};
    return CancelBookingResult(
      bookingId: booking['id'] as String? ?? '',
      status: booking['status'] as String? ?? 'CANCELLED',
      penaltyAmount: double.tryParse(cancellation['penaltyAmount']?.toString() ?? '0') ?? 0.0,
      refundAmount: double.tryParse(cancellation['refundAmount']?.toString() ?? '0') ?? 0.0,
      message: 'Booking cancelled successfully',
    );
  }
}
