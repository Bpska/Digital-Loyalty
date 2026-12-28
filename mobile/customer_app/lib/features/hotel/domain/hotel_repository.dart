import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';

abstract interface class HotelRepository {
  Future<List<HotelOffer>> getOffers();

  Future<List<HotelFlagship>> getFlagships();

  Future<List<HotelProperty>> searchProperties({
    String? destination,
    DateTime? checkIn,
    DateTime? checkOut,
    int? guests,
  });

  Future<HotelProperty> getPropertyDetails(String propertyId);

  Future<List<HotelRoomType>> getRoomTypes(String propertyId);

  Future<List<String>> getHourlyStartTimes({
    required String propertyId,
    required String roomTypeId,
    required String checkIn,
    required int roomCount,
    int? packHours,
  });

  Future<HotelQuote> getQuote({
    required String propertyId,
    required String checkIn,
    required String checkOut,
    required List<QuoteRoomItem> rooms,
    String? couponCode,
    String? stayMode,
    int? packHours,
    String? checkInTime,
  });

  Future<HotelHold> createHold({
    required String quoteId,
    required String signature,
    String? idempotencyKey,
  });

  Future<HotelBooking> confirmBooking({
    required String holdId,
    required String guestName,
    required String guestPhone,
    String? guestEmail,
    String? arrivalTime,
    String? specialRequests,
    String? idempotencyKey,
  });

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
  });

  Future<List<HotelBooking>> getCustomerBookings();

  Future<HotelBooking> getCustomerBooking(String bookingId);

  Future<PaymentOrder> createPaymentOrder({
    required String bookingId,
    String? idempotencyKey,
  });

  Future<void> verifyPayment({
    required String bookingId,
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
  });

  Future<CancelBookingResult> cancelBooking({
    required String bookingId,
    String? reason,
    String? idempotencyKey,
  });
}
