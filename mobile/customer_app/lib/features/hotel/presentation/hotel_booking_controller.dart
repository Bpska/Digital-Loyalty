import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_repository.dart';

final hotelRepositoryProvider = Provider<HotelRepository>((ref) {
  throw UnimplementedError('Overridden in bootstrap.');
});

final customerBookingsProvider = FutureProvider.autoDispose<List<HotelBooking>>((ref) async {
  final repo = ref.watch(hotelRepositoryProvider);
  return repo.getCustomerBookings();
});

final hotelPropertyDetailsProvider = FutureProvider.autoDispose.family<HotelProperty, String>((ref, id) async {
  final repo = ref.watch(hotelRepositoryProvider);
  return repo.getPropertyDetails(id);
});

final publicHotelPropertiesProvider = FutureProvider.autoDispose<List<HotelProperty>>((ref) async {
  final repo = ref.watch(hotelRepositoryProvider);
  return repo.searchProperties();
});

final hotelOffersProvider = FutureProvider.autoDispose<List<HotelOffer>>((ref) async {
  final repo = ref.watch(hotelRepositoryProvider);
  return repo.getOffers();
});

final hotelFlagshipsProvider = FutureProvider.autoDispose<List<HotelFlagship>>((ref) async {
  final repo = ref.watch(hotelRepositoryProvider);
  return repo.getFlagships();
});

final class HotelBookingState {
  const HotelBookingState({
    this.isLoading = false,
    this.quote,
    this.hold,
    this.activeBooking,
    this.paymentOrder,
    this.cancelResult,
    this.errorMessage,
  });

  final bool isLoading;
  final HotelQuote? quote;
  final HotelHold? hold;
  final HotelBooking? activeBooking;
  final PaymentOrder? paymentOrder;
  final CancelBookingResult? cancelResult;
  final String? errorMessage;

  HotelBookingState copyWith({
    bool? isLoading,
    HotelQuote? quote,
    HotelHold? hold,
    HotelBooking? activeBooking,
    PaymentOrder? paymentOrder,
    CancelBookingResult? cancelResult,
    String? errorMessage,
    bool clearError = false,
  }) {
    return HotelBookingState(
      isLoading: isLoading ?? this.isLoading,
      quote: quote ?? this.quote,
      hold: hold ?? this.hold,
      activeBooking: activeBooking ?? this.activeBooking,
      paymentOrder: paymentOrder ?? this.paymentOrder,
      cancelResult: cancelResult ?? this.cancelResult,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

final class HotelBookingController extends Notifier<HotelBookingState> {
  String? get lastErrorMessage => state.errorMessage;

  @override
  HotelBookingState build() {
    return const HotelBookingState();
  }

  HotelRepository get _repository => ref.read(hotelRepositoryProvider);

  Future<HotelQuote?> requestQuote({
    required String propertyId,
    required String checkIn,
    required String checkOut,
    required List<QuoteRoomItem> rooms,
    String? couponCode,
    String? stayMode,
    int? packHours,
    String? checkInTime,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final quote = await _repository.getQuote(
        propertyId: propertyId,
        checkIn: checkIn,
        checkOut: checkOut,
        rooms: rooms,
        couponCode: couponCode,
        stayMode: stayMode,
        packHours: packHours,
        checkInTime: checkInTime,
      );
      state = state.copyWith(isLoading: false, quote: quote);
      unawaited(ref.read(customerActivityTrackerProvider).trackCartAdd(
            cartKey: 'hotel:$propertyId',
            cartItemKey: 'hotel:${quote.quoteId}',
            businessId: propertyId,
            itemType: 'HOTEL',
            itemId: propertyId,
            itemName: 'Hotel Stay ($checkIn to $checkOut)',
            amountPaise: (quote.grandTotal * 100).round(),
          ));
      return quote;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return null;
    }
  }

  Future<HotelHold?> createHold({
    required String quoteId,
    required String signature,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final hold = await _repository.createHold(
        quoteId: quoteId,
        signature: signature,
      );
      state = state.copyWith(isLoading: false, hold: hold);
      unawaited(ref.read(customerActivityTrackerProvider).trackCheckoutStarted(
            cartKey: 'hotel:${hold.propertyId}',
            cartItemKey: 'hotel:$quoteId',
            businessId: hold.propertyId,
            itemType: 'HOTEL',
            itemId: hold.propertyId,
            itemName: 'Hotel Stay',
            amountPaise: (hold.grandTotal * 100).round(),
            checkoutAttemptId: hold.holdId,
          ));
      return hold;
    } catch (e) {
      unawaited(ref.read(customerActivityTrackerProvider).trackCheckoutFailure(
            cartKey: 'hotel:${state.quote?.propertyId ?? 'unknown'}',
            cartItemKey: 'hotel:$quoteId',
            businessId: state.quote?.propertyId,
            itemType: 'HOTEL',
            itemId: state.quote?.propertyId,
            itemName: 'Hotel Stay',
            reasonCode: 'ROOM_UNAVAILABLE',
            reasonLabel: 'Room unavailable',
          ));
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return null;
    }
  }

  Future<HotelBooking?> confirmBooking({
    required String holdId,
    required String guestName,
    required String guestPhone,
    String? guestEmail,
    String? arrivalTime,
    String? specialRequests,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final booking = await _repository.confirmBooking(
        holdId: holdId,
        guestName: guestName,
        guestPhone: guestPhone,
        guestEmail: guestEmail,
        arrivalTime: arrivalTime,
        specialRequests: specialRequests,
      );
      state = state.copyWith(isLoading: false, activeBooking: booking);
      ref.invalidate(customerBookingsProvider);
      ref.invalidate(hotelBookingsProvider);
      return booking;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return null;
    }
  }

  Future<CancelBookingResult?> cancelBooking({
    required String bookingId,
    String? reason,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final result = await _repository.cancelBooking(
        bookingId: bookingId,
        reason: reason,
      );
      state = state.copyWith(isLoading: false, cancelResult: result);
      ref.invalidate(customerBookingsProvider);
      ref.invalidate(hotelBookingsProvider);
      return result;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return null;
    }
  }

  Future<PaymentOrder?> createPaymentOrder(String bookingId) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final order = await _repository.createPaymentOrder(bookingId: bookingId);
      state = state.copyWith(isLoading: false, paymentOrder: order);
      return order;
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return null;
    }
  }

  Future<bool> verifyPayment({
    required String bookingId,
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repository.verifyPayment(
        bookingId: bookingId,
        razorpayOrderId: razorpayOrderId,
        razorpayPaymentId: razorpayPaymentId,
        razorpaySignature: razorpaySignature,
      );
      unawaited(ref.read(customerActivityTrackerProvider).trackOrderPending(
            cartKey: 'hotel:${state.hold?.propertyId ?? state.quote?.propertyId ?? bookingId}',
            cartItemKey: 'hotel:${state.quote?.quoteId ?? bookingId}',
            businessId: state.hold?.propertyId ?? state.quote?.propertyId,
            itemType: 'HOTEL',
            itemId: state.hold?.propertyId ?? state.quote?.propertyId ?? bookingId,
            itemName: 'Hotel Booking ${state.activeBooking?.bookingNumber ?? bookingId}',
            orderOrBookingId: bookingId,
          ));
      state = state.copyWith(isLoading: false);
      return true;
    } catch (e) {
      unawaited(ref.read(customerActivityTrackerProvider).trackCheckoutFailure(
            cartKey: 'hotel:${state.hold?.propertyId ?? state.quote?.propertyId ?? bookingId}',
            cartItemKey: 'hotel:${state.quote?.quoteId ?? bookingId}',
            businessId: state.hold?.propertyId ?? state.quote?.propertyId,
            itemType: 'HOTEL',
            itemId: state.hold?.propertyId ?? state.quote?.propertyId ?? bookingId,
            itemName: 'Hotel Booking ${state.activeBooking?.bookingNumber ?? bookingId}',
            orderOrBookingId: bookingId,
            reasonCode: 'PAYMENT_DECLINED',
            reasonLabel: 'Payment declined',
          ));
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
      return false;
    }
  }
}

final hotelBookingControllerProvider =
    NotifierProvider<HotelBookingController, HotelBookingState>(
  HotelBookingController.new,
);
