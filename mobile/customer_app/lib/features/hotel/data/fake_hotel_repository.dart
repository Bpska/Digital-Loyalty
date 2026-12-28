import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_repository.dart';
import 'package:uuid/uuid.dart';

final class FakeHotelRepository implements HotelRepository {
  @override
  Future<List<String>> getHourlyStartTimes({
    required String propertyId,
    required String roomTypeId,
    required String checkIn,
    required int roomCount,
    int? packHours,
  }) async => const [];

  final List<HotelProperty> _properties = [
    const HotelProperty(
      id: 'prop-001',
      name: 'The Oberoi Grand Palace & Spa',
      city: 'Bengaluru',
      address: '37 MG Road, Central Business District, Bengaluru 560001',
      tagline: '5-Star Luxury Sanctuary in the Heart of the Garden City',
      starRating: 4.9,
      reviewScore: 4.9,
      reviewCount: 1420,
      startingPrice: 5899.0,
      heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      images: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      ],
      amenities: [
        'Free Ultra High-Speed Wi-Fi',
        'Temperature Controlled Pool',
        'Ayurvedic Luxury Spa',
        'Award-winning Pan-Asian Dining',
        '24/7 Butler Service',
        'Valet Parking',
      ],
    ),
    const HotelProperty(
      id: 'prop-002',
      name: 'Taj Gateway Resort & Spa',
      city: 'Mysuru',
      address: 'Bannur Road, Near Lalitha Mahal, Mysuru 570028',
      tagline: 'Regal Heritage Hospitality amidst lush hills',
      starRating: 4.8,
      reviewScore: 4.7,
      reviewCount: 890,
      startingPrice: 4450.0,
      heroImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
      amenities: [
        'Free Wi-Fi',
        'Heritage Gardens',
        'Outdoor Infinity Pool',
        'Royal High Tea',
      ],
    ),
    const HotelProperty(
      id: 'prop-003',
      name: 'Hyatt Centric Candolim Beach',
      city: 'Goa',
      address: 'Anna Waddo, Main Candolim Road, Goa 403515',
      tagline: 'Vibrant coastal escape 200m from Arabian Sea',
      starRating: 4.7,
      reviewScore: 4.6,
      reviewCount: 650,
      startingPrice: 6200.0,
      heroImage: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
      amenities: [
        'Private Beach Access',
        'Pool Bar',
        'Live Music Evenings',
        'Watersports Desk',
      ],
    ),
  ];

  final List<HotelBooking> _bookings = [
    HotelBooking(
      id: 'bk-mock-001',
      bookingNumber: 'HTL-2026-KR10582',
      status: 'CONFIRMED',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: '2026-10-18',
      checkOut: '2026-10-20',
      nightsCount: 2,
      guestName: 'Rahul Sharma',
      guestPhone: '+919876543210',
      guestEmail: 'rahul.sharma@example.com',
      arrivalTime: '14:00',
      specialRequests: 'High floor, Quiet room, King bed',
      grandTotal: 6494.0,
      advanceAmount: 0.0,
      balanceAmount: 6494.0,
      paidAmount: 0.0,
      propertyName: 'The Oberoi Grand Palace & Spa',
      propertyCity: 'Bengaluru',
      propertyHeroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      createdAt: DateTime.now().subtract(const Duration(days: 2)),
    ),
  ];

  @override
  Future<List<HotelOffer>> getOffers() async {
    return const [
      HotelOffer(
        id: 'offer-jagmag-stay',
        code: 'IXIDIWALI',
        title: 'Flat 85% Off',
        discountPercent: 85,
        description: 'on Hotels · JAGMAG STAY SALE 4-9 Nov',
        category: 'HOTEL',
        tag: 'JAGMAG STAY SALE',
        bannerGradient: ['#7C2D12', '#DC2626'],
      ),
      HotelOffer(
        id: 'offer-rbl-card',
        code: 'RBLHOTEL',
        title: 'Flat 10% Off',
        discountPercent: 10,
        description: 'on Domestic Hotels with RBL Bank Credit Cards',
        category: 'BANK',
        tag: 'BANK OFFER',
        bankName: 'RBL BANK',
        bannerGradient: ['#1E1B4B', '#4338CA'],
      ),
      HotelOffer(
        id: 'offer-hdfc-card',
        code: 'HDFCHOTEL',
        title: 'Instant 15% Savings on Stays',
        discountPercent: 15,
        description: 'With HDFC Bank NetBanking & Cards',
        category: 'BANK',
        tag: 'BANK OFFER',
        bankName: 'HDFC BANK',
        bannerGradient: ['#064E3B', '#059669'],
      ),
    ];
  }

  @override
  Future<List<HotelFlagship>> getFlagships() async {
    return const [
      HotelFlagship(
        id: 'lords',
        name: 'Lords Hotels & Resorts',
        brand: 'Lords',
        logo: '👑 Lords',
        subtitle: 'HOTELS & RESORTS',
        bannerColor: '#C62828',
        image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
        propertyCount: 14,
      ),
      HotelFlagship(
        id: 'treebo',
        name: 'Treebo Trend & Club',
        brand: 'treebo',
        logo: '🌿 treebo',
        subtitle: 'VERIFIED STAYS',
        bannerColor: '#00897B',
        image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80',
        propertyCount: 22,
      ),
      HotelFlagship(
        id: 'oyo',
        name: 'OYO Rooms & Flagship',
        brand: 'OYO',
        logo: 'OYO',
        subtitle: 'SUPER VALUE',
        bannerColor: '#EE2E24',
        image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=600&q=80',
        propertyCount: 38,
      ),
      HotelFlagship(
        id: 'mayfair',
        name: 'Mayfair Lagoon & Heritage',
        brand: 'Mayfair',
        logo: '⚜️ MAYFAIR',
        subtitle: 'LUXURY RESORT',
        bannerColor: '#0F2537',
        image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=600&q=80',
        propertyCount: 8,
      ),
      HotelFlagship(
        id: 'swosti',
        name: 'Swosti Premium & Chilika',
        brand: 'Swosti',
        logo: '✨ SWOSTI',
        subtitle: 'PREMIUM SUITES',
        bannerColor: '#303F9F',
        image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
        propertyCount: 6,
      ),
    ];
  }

  @override
  Future<List<HotelProperty>> searchProperties({
    String? destination,
    DateTime? checkIn,
    DateTime? checkOut,
    int? guests,
  }) async {
    await Future.delayed(const Duration(milliseconds: 200));
    if (destination == null || destination.trim().isEmpty) return _properties;
    final query = destination.toLowerCase().trim();
    return _properties
        .where((p) => p.city.toLowerCase().contains(query) || p.name.toLowerCase().contains(query))
        .toList();
  }

  @override
  Future<HotelProperty> getPropertyDetails(String propertyId) async {
    await Future.delayed(const Duration(milliseconds: 50));
    final prop = _properties.firstWhere(
      (p) => p.id == propertyId || p.name.toLowerCase().contains(propertyId.toLowerCase()),
      orElse: () => _properties.first,
    );
    return HotelProperty(
      id: prop.id,
      name: prop.name,
      city: prop.city,
      address: prop.address,
      tagline: prop.tagline,
      description: prop.description,
      starRating: prop.starRating,
      reviewScore: prop.reviewScore,
      reviewCount: prop.reviewCount,
      startingPrice: prop.startingPrice,
      heroImage: prop.heroImage,
      images: prop.images.isNotEmpty ? prop.images : [
        prop.heroImage,
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      ],
      amenities: prop.amenities,
      policies: prop.policies,
      hourlyStayAvailable: true,
      hourlyRate: 999.0,
      hourlyPackHours: 3,
      checkInTime: '12:00 PM',
      checkOutTime: '11:00 AM',
      coupleFriendly: true,
      localIdAccepted: true,
      roomTypes: const [
        HotelRoomType(
          id: 'room-deluxe-01',
          name: 'Classic Deluxe AC Room',
          description: 'Spacious 280 sq ft room with King Bed, City View, Geyser, TV, and High-Speed Wi-Fi.',
          bedType: '1 King Bed',
          roomSize: '280 sq ft',
          pricePerNight: 2499.0,
          image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
          amenities: ['King Bed', 'AC', 'Free Wi-Fi', 'TV', 'Geyser', 'Housekeeping'],
        ),
        HotelRoomType(
          id: 'room-suite-02',
          name: 'Executive Balcony Suite',
          description: '450 sq ft suite with private balcony, bathtub, lounge seating, and complimentary breakfast.',
          bedType: '1 Super King Bed',
          roomSize: '450 sq ft',
          pricePerNight: 3999.0,
          image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
          amenities: ['Super King Bed', 'Balcony', 'Bathtub', 'Smart TV', 'Free Breakfast', 'Lounge Access'],
        ),
        HotelRoomType(
          id: 'room-presidential-03',
          name: 'Grand Presidential Suite',
          description: '650 sq ft oceanfront suite with jacuzzi, 2 king beds, living room, and butler service.',
          bedType: '2 King Beds',
          roomSize: '650 sq ft',
          pricePerNight: 5800.0,
          image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
          amenities: ['2 King Beds', 'Oceanfront', 'Jacuzzi', '2 Bathrooms', 'All Meals', '24/7 Butler'],
        ),
      ],
      hourlyStayConfigs: const [
        HotelHourlyConfig(hours: 3, tariffRate: 999, title: '3 Hours Flexi Stay'),
        HotelHourlyConfig(hours: 6, tariffRate: 1599, title: '6 Hours Day-Use'),
        HotelHourlyConfig(hours: 12, tariffRate: 2299, title: '12 Hours Business Pass'),
      ],
      highlights: const [
        'Top Rated Location',
        'Prompt Room Service',
        'Sanitized & Clean Stays',
        'Express Check-In',
      ],
    );
  }

  @override
  Future<List<HotelRoomType>> getRoomTypes(String propertyId) async {
    await Future.delayed(const Duration(milliseconds: 150));
    return const [
      HotelRoomType(
        id: 'room-deluxe-01',
        name: 'Deluxe City View Room',
        description: 'Spacious room with floor-to-ceiling windows overlooking Bengaluru skyline.',
        maxAdults: 2,
        maxChildren: 1,
        maxOccupancy: 3,
        baseOccupancy: 2,
        bedType: '1 King Bed or 2 Twin Beds',
        roomSize: '380 sq ft',
        pricePerNight: 3247.0,
        amenities: ['City View', 'Air Conditioning', 'Bathtub', 'Balcony', 'Nespresso Machine'],
      ),
      HotelRoomType(
        id: 'room-exec-02',
        name: 'Executive Garden Suite',
        description: 'Separate living and sleeping areas with serene private landscaped terrace.',
        maxAdults: 3,
        maxChildren: 2,
        maxOccupancy: 4,
        baseOccupancy: 2,
        bedType: '1 Super King Bed',
        roomSize: '560 sq ft',
        pricePerNight: 5120.0,
        amenities: ['Garden View', 'Separate Living Room', 'Lounge Access', 'Jacuzzi'],
      ),
    ];
  }

  @override
  Future<HotelQuote> getQuote({
    required String propertyId,
    required String checkIn,
    required String checkOut,
    required List<QuoteRoomItem> rooms,
    String? couponCode,
    String? stayMode,
    int? packHours,
    String? checkInTime,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    final property = await getPropertyDetails(propertyId);
    final count = rooms.fold<int>(0, (sum, r) => sum + r.count);
    final roomPrice = property.startingPrice * (count > 0 ? count : 1);
    final subtotal = roomPrice * 2;
    final discount = couponCode != null && couponCode.isNotEmpty ? 500.0 : 0.0;
    final tax = (subtotal - discount) * 0.12;
    final grandTotal = (subtotal - discount) + tax;

    return HotelQuote(
      quoteId: const Uuid().v4(),
      signature: 'mock-sig-${const Uuid().v4().replaceAll('-', '')}',
      expiresAt: DateTime.now().add(const Duration(minutes: 15)),
      grandTotal: grandTotal,
      subtotal: subtotal,
      discountTotal: discount,
      taxTotal: tax,
      feeTotal: 0.0,
      paymentMode: 'PAY_AT_HOTEL',
      advancePercent: 0.0,
      advanceAmount: 0.0,
      balanceAtHotel: grandTotal,
      propertyId: property.id,
      propertyName: property.name,
    );
  }

  @override
  Future<HotelHold> createHold({
    required String quoteId,
    required String signature,
    String? idempotencyKey,
  }) async {
    await Future.delayed(const Duration(milliseconds: 250));
    return HotelHold(
      holdId: const Uuid().v4(),
      status: 'ACTIVE',
      expiresAt: DateTime.now().add(const Duration(minutes: 15)),
      quoteId: quoteId,
      propertyId: _properties.first.id,
      grandTotal: 6494.0,
    );
  }

  @override
  Future<HotelBooking> confirmBooking({
    required String holdId,
    required String guestName,
    required String guestPhone,
    String? guestEmail,
    String? arrivalTime,
    String? specialRequests,
    String? idempotencyKey,
  }) async {
    await Future.delayed(const Duration(milliseconds: 400));
    final id = const Uuid().v4();
    final booking = HotelBooking(
      id: id,
      bookingNumber: 'HTL-2026-${id.replaceAll('-', '').substring(0, 8).toUpperCase()}',
      status: 'CONFIRMED',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: DateTime.now().add(const Duration(days: 7)).toIso8601String().substring(0, 10),
      checkOut: DateTime.now().add(const Duration(days: 9)).toIso8601String().substring(0, 10),
      nightsCount: 2,
      guestName: guestName,
      guestPhone: guestPhone,
      guestEmail: guestEmail,
      arrivalTime: arrivalTime,
      specialRequests: specialRequests,
      grandTotal: 6494.0,
      advanceAmount: 0.0,
      balanceAmount: 6494.0,
      paidAmount: 0.0,
      propertyName: _properties.first.name,
      propertyCity: _properties.first.city,
      propertyHeroImage: _properties.first.heroImage,
      createdAt: DateTime.now(),
    );
    _bookings.insert(0, booking);
    return booking;
  }

  @override
  Future<HotelBooking> publicBook({
    required String propertyId,
    required String guestName,
    required String guestPhone,
    String? guestEmail,
    required String checkIn,
    required String checkOut,
    double? tariff,
    int? adults,
    String? specialRequests,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    final property = _properties.firstWhere(
      (p) => p.id == propertyId,
      orElse: () => _properties.first,
    );
    final booking = HotelBooking(
      id: const Uuid().v4(),
      bookingNumber: 'HTL-2026-${const Uuid().v4().substring(0, 8).toUpperCase()}',
      status: 'CONFIRMED',
      paymentMode: 'PAY_AT_HOTEL',
      checkIn: checkIn,
      checkOut: checkOut,
      nightsCount: 2,
      guestName: guestName,
      guestPhone: guestPhone,
      guestEmail: guestEmail,
      specialRequests: specialRequests,
      grandTotal: tariff ?? 5598.0,
      advanceAmount: 0.0,
      balanceAmount: tariff ?? 5598.0,
      paidAmount: 0.0,
      propertyName: property.name,
      propertyCity: property.city,
      propertyHeroImage: property.heroImage,
      createdAt: DateTime.now(),
    );
    _bookings.insert(0, booking);
    return booking;
  }

  @override
  Future<List<HotelBooking>> getCustomerBookings() async {
    await Future.delayed(const Duration(milliseconds: 200));
    return List.unmodifiable(_bookings);
  }

  @override
  Future<HotelBooking> getCustomerBooking(String bookingId) async {
    await Future.delayed(const Duration(milliseconds: 150));
    return _bookings.firstWhere(
      (b) => b.id == bookingId || b.bookingNumber == bookingId,
      orElse: () => _bookings.first,
    );
  }

  @override
  Future<PaymentOrder> createPaymentOrder({
    required String bookingId,
    String? idempotencyKey,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    final booking = await getCustomerBooking(bookingId);
    return PaymentOrder(
      paymentId: const Uuid().v4(),
      orderId: 'order_mock_${const Uuid().v4().substring(0, 12)}',
      keyId: 'rzp_test_scanloyal123',
      amountPaise: (booking.grandTotal * 100).toInt(),
      currency: 'INR',
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      prefillName: booking.guestName,
      prefillEmail: booking.guestEmail,
      prefillPhone: booking.guestPhone,
    );
  }

  @override
  Future<void> verifyPayment({
    required String bookingId,
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    // Simulated verification success
  }

  @override
  Future<CancelBookingResult> cancelBooking({
    required String bookingId,
    String? reason,
    String? idempotencyKey,
  }) async {
    await Future.delayed(const Duration(milliseconds: 400));
    final index = _bookings.indexWhere((b) => b.id == bookingId || b.bookingNumber == bookingId);
    if (index != -1) {
      final old = _bookings[index];
      _bookings[index] = HotelBooking(
        id: old.id,
        bookingNumber: old.bookingNumber,
        status: 'CANCELLED',
        paymentMode: old.paymentMode,
        checkIn: old.checkIn,
        checkOut: old.checkOut,
        nightsCount: old.nightsCount,
        guestName: old.guestName,
        guestPhone: old.guestPhone,
        guestEmail: old.guestEmail,
        grandTotal: old.grandTotal,
        advanceAmount: old.advanceAmount,
        balanceAmount: old.balanceAmount,
        paidAmount: 0.0,
        propertyName: old.propertyName,
        propertyCity: old.propertyCity,
        propertyHeroImage: old.propertyHeroImage,
        createdAt: old.createdAt,
      );
    }
    return CancelBookingResult(
      bookingId: bookingId,
      status: 'CANCELLED',
      penaltyAmount: 0.0,
      refundAmount: 0.0,
      message: 'Booking cancelled with zero cancellation penalty.',
    );
  }
}
