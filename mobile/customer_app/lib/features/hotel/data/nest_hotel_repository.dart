import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/features/hotel/data/drift_hotel_cache.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_repository.dart';
import 'package:uuid/uuid.dart';

final class NestHotelRepository implements HotelRepository {
  NestHotelRepository(this._api, [this._cache]);

  final ApiClient _api;
  final DriftHotelCache? _cache;
  static const _uuid = Uuid();

  @override
  Future<List<HotelOffer>> getOffers() async {
    final response = await _api.dio.get<List<dynamic>>(
      '/public/hotels/offers',
      options: Options(extra: {'skipAuth': true}),
    );
    return (response.data ?? [])
        .map((e) => HotelOffer.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<HotelFlagship>> getFlagships() async {
    final response = await _api.dio.get<List<dynamic>>(
      '/public/hotels/flagships',
      options: Options(extra: {'skipAuth': true}),
    );
    return (response.data ?? [])
        .map((e) => HotelFlagship.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<HotelProperty>> searchProperties({
    String? destination,
    DateTime? checkIn,
    DateTime? checkOut,
    int? guests,
  }) async {
    if (_cache != null) {
      final cached = await _cache.readProperties(destination: destination);
      if (cached != null &&
          cached.status == ResourceStatus.fresh &&
          cached.data != null) {
        return cached.data!;
      }
    }
    final response = await _api.dio.get<List<dynamic>>(
      '/public/hotels/properties',
      options: Options(extra: {'skipAuth': true}),
    );
    final properties = (response.data ?? []).map((item) {
      final map = item as Map<String, dynamic>;
      final amenities =
          (map['amenities'] as List<dynamic>?)
              ?.map(
                (a) => (a['amenity']?['name'] ?? a['name'])?.toString() ?? '',
              )
              .where((s) => s.isNotEmpty)
              .toList() ??
          const <String>[];

      double lowestPrice = 0;
      final roomTypes = (map['roomTypes'] as List<dynamic>?) ?? [];
      for (final rt in roomTypes) {
        final ratePlans = (rt['ratePlans'] as List<dynamic>?) ?? [];
        for (final rp in ratePlans) {
          final base = (rp['ratePlan']?['baseRate'] ?? rp['baseRate'] ?? rp['ratePlan']?['rate'] ?? rp['rate'] as num?)?.toDouble();
          if (base != null && base > 0 && (lowestPrice == 0 || base < lowestPrice)) {
            lowestPrice = base;
          }
        }
      }
      if (lowestPrice == 0) {
        lowestPrice = (map['startingPrice'] as num?)?.toDouble() ?? 0;
      }

      final star = (map['starRating'] as num?)?.toDouble() ?? 0;
      final hero = map['heroImage']?.toString() ??
          map['coverImage']?.toString() ?? '';

      return HotelProperty(
        id: map['id']?.toString() ?? '',
        name: map['name']?.toString() ?? '',
        city: map['city']?.toString() ?? '',
        address: map['addressLine1']?.toString() ?? '',
        tagline: map['description']?.toString() ?? '',
        starRating: star,
        reviewScore: (map['reviewScore'] as num?)?.toDouble() ?? 0,
        reviewCount: (map['reviewCount'] as num?)?.toInt() ?? 0,
        startingPrice: lowestPrice,
        heroImage: hero,
        amenities: amenities,
      );
    }).toList();
    if (_cache != null) {
      await _cache.writeProperties(
        destination: destination,
        properties: properties,
      );
    }
    return properties;
  }

  @override
  Future<HotelProperty> getPropertyDetails(String propertyId) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/public/hotels/properties/$propertyId',
      options: Options(extra: {'skipAuth': true}),
    );
    final property = response.data;
    if (property == null) throw StateError('Hotel property response was empty');
    final roomTypes = (property['roomTypes'] as List<dynamic>?) ?? [];
    double lowestPrice = 0;
    for (final rt in roomTypes) {
      final ratePlans = (rt['ratePlans'] as List<dynamic>?) ?? [];
      for (final rp in ratePlans) {
        final base = (rp['ratePlan']?['baseRate'] ?? rp['baseRate'] ?? rp['ratePlan']?['rate'] ?? rp['rate'] as num?)?.toDouble();
        if (base != null && base > 0 && (lowestPrice == 0 || base < lowestPrice)) {
          lowestPrice = base;
        }
      }
    }
    if (lowestPrice > 0 && property['startingPrice'] == null) {
      property['startingPrice'] = lowestPrice;
    }
    return HotelProperty.fromJson(property);
  }

  @override
  Future<List<HotelRoomType>> getRoomTypes(String propertyId) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/public/hotels/properties/$propertyId',
      options: Options(extra: {'skipAuth': true}),
    );
    final roomTypes = response.data?['roomTypes'] as List<dynamic>? ?? [];
    return roomTypes
        .map((item) => HotelRoomType.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Map<String, dynamic>> getRoomOptions(String propertyId) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/public/hotels/properties/$propertyId',
      options: Options(extra: {'skipAuth': true}),
    );
    final property = response.data;
    if (property == null) {
      throw StateError('Hotel room options response was empty');
    }
    return property;
  }

  @override
  Future<List<String>> getHourlyStartTimes({
    required String propertyId,
    required String roomTypeId,
    required String checkIn,
    required int roomCount,
    int? packHours,
  }) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/public/hotels/$propertyId/hourly-availability',
      queryParameters: {
        'roomTypeId': roomTypeId,
        'checkIn': checkIn,
        'roomCount': roomCount,
        if (packHours != null) 'packHours': packHours,
      },
      options: Options(extra: {'skipAuth': true}),
    );
    final slots = response.data?['slots'] as List? ?? const [];
    return slots.whereType<Map>().map((slot) => slot['checkInTime']).whereType<String>().toList();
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
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/public/hotels/$propertyId/quotes',
      data: {
        'checkIn': checkIn,
        'checkOut': checkOut,
        'rooms': rooms.map((room) => room.toJson()).toList(),
        if (couponCode != null && couponCode.isNotEmpty)
          'couponCode': couponCode,
        if (stayMode != null && stayMode.isNotEmpty) 'stayMode': stayMode,
        if (packHours != null) 'packHours': packHours,
        if (checkInTime != null && checkInTime.isNotEmpty)
          'checkInTime': checkInTime,
      },
      options: Options(extra: {'skipAuth': true}),
    );
    final quote = response.data;
    if (quote == null) throw StateError('Hotel quote response was empty');
    return HotelQuote.fromJson(quote);
  }

  @override
  Future<HotelHold> createHold({
    required String quoteId,
    required String signature,
    String? idempotencyKey,
  }) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/hotel/holds',
      data: {'quoteId': quoteId, 'signature': signature},
      options: Options(
        headers: {'Idempotency-Key': idempotencyKey ?? _uuid.v4()},
      ),
    );
    final hold = response.data;
    if (hold == null) throw StateError('Hotel hold response was empty');
    return HotelHold.fromJson(hold);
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
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/hotel/holds/$holdId/confirm',
      data: {
        'guestName': guestName,
        'guestPhone': guestPhone,
        if (guestEmail != null && guestEmail.isNotEmpty)
          'guestEmail': guestEmail,
        if (arrivalTime != null && arrivalTime.isNotEmpty)
          'arrivalTime': arrivalTime,
        if (specialRequests != null && specialRequests.isNotEmpty)
          'specialRequests': specialRequests,
      },
      options: Options(
        headers: {'Idempotency-Key': idempotencyKey ?? _uuid.v4()},
      ),
    );
    final booking = response.data;
    if (booking == null) throw StateError('Hotel booking response was empty');
    return HotelBooking.fromJson(booking);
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
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/public/hotels/$propertyId/book',
      data: {
        'guestName': guestName,
        'guestPhone': guestPhone,
        if (guestEmail != null && guestEmail.isNotEmpty) 'guestEmail': guestEmail,
        'checkIn': checkIn,
        'checkOut': checkOut,
        if (tariff != null) 'tariff': tariff,
        if (adults != null) 'adults': adults,
        if (specialRequests != null && specialRequests.isNotEmpty)
          'specialRequests': specialRequests,
      },
      options: Options(extra: {'skipAuth': true}),
    );
    final booking = response.data;
    if (booking == null) throw StateError('Hotel public booking response was empty');
    return HotelBooking.fromJson(booking);
  }

  @override
  Future<List<HotelBooking>> getCustomerBookings() async {
    final response = await _api.dio.get<List<dynamic>>(
      '/customer/hotel/bookings',
    );
    return (response.data ?? [])
        .map((item) => HotelBooking.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<HotelBooking> getCustomerBooking(String bookingId) async {
    final response = await _api.dio.get<Map<String, dynamic>>(
      '/customer/hotel/bookings/$bookingId',
    );
    final booking = response.data;
    if (booking == null) throw StateError('Hotel booking response was empty');
    return HotelBooking.fromJson(booking);
  }

  @override
  Future<PaymentOrder> createPaymentOrder({
    required String bookingId,
    String? idempotencyKey,
  }) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/hotel/bookings/$bookingId/payment-order',
      options: Options(
        headers: {'Idempotency-Key': idempotencyKey ?? _uuid.v4()},
      ),
    );
    final order = response.data;
    if (order == null) {
      throw StateError('Hotel payment order response was empty');
    }
    return PaymentOrder.fromJson(order);
  }

  @override
  Future<void> verifyPayment({
    required String bookingId,
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
  }) async {
    await _api.dio.post(
      '/customer/hotel/bookings/$bookingId/payment-verify',
      data: {
        'razorpayOrderId': razorpayOrderId,
        'razorpayPaymentId': razorpayPaymentId,
        'razorpaySignature': razorpaySignature,
      },
    );
  }

  @override
  Future<CancelBookingResult> cancelBooking({
    required String bookingId,
    String? reason,
    String? idempotencyKey,
  }) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/hotel/bookings/$bookingId/cancel',
      data: {if (reason != null && reason.isNotEmpty) 'reason': reason},
      options: Options(
        headers: {'Idempotency-Key': idempotencyKey ?? _uuid.v4()},
      ),
    );
    final result = response.data;
    if (result == null) {
      throw StateError('Hotel cancellation response was empty');
    }
    return CancelBookingResult.fromJson(result);
  }
}
