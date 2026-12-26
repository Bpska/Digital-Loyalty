import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

class CustomerVipPassItem {
  final String id;
  final String businessId;
  final String businessName;
  final String passNumber;
  final String passName;
  final String effectiveStatus;
  final bool usable;
  final String holderName;
  final double qualifyingSpend;
  final DateTime validUntil;
  final String discountType;
  final double discountValue;
  final double? maxDiscountPerVisit;
  final double minBillAmount;
  final int? maxVisits;
  final int visitsUsed;
  final int? remainingVisits;
  final String qrPayload;
  final String nonTransferableNote;

  const CustomerVipPassItem({
    required this.id,
    required this.businessId,
    required this.businessName,
    required this.passNumber,
    required this.passName,
    required this.effectiveStatus,
    required this.usable,
    required this.holderName,
    required this.qualifyingSpend,
    required this.validUntil,
    required this.discountType,
    required this.discountValue,
    this.maxDiscountPerVisit,
    required this.minBillAmount,
    this.maxVisits,
    required this.visitsUsed,
    this.remainingVisits,
    required this.qrPayload,
    required this.nonTransferableNote,
  });

  factory CustomerVipPassItem.fromJson(Map<String, dynamic> json) {
    return CustomerVipPassItem(
      id: (json['id'] ?? '').toString(),
      businessId: (json['businessId'] ?? '').toString(),
      businessName: (json['businessName'] ?? 'Hotel Partner').toString(),
      passNumber: (json['passNumber'] ?? '').toString(),
      passName: (json['passName'] ?? 'Royal VIP Pass').toString(),
      effectiveStatus: (json['effectiveStatus'] ?? json['status'] ?? 'ACTIVE').toString(),
      usable: json['usable'] == true,
      holderName: (json['holderName'] ?? 'Guest').toString(),
      qualifyingSpend: _toDouble(json['qualifyingSpend']),
      validUntil: DateTime.tryParse((json['validUntil'] ?? '').toString()) ?? DateTime.now(),
      discountType: (json['discountType'] ?? 'PERCENT').toString(),
      discountValue: _toDouble(json['discountValue']),
      maxDiscountPerVisit: json['maxDiscountPerVisit'] != null ? _toDouble(json['maxDiscountPerVisit']) : null,
      minBillAmount: _toDouble(json['minBillAmount']),
      maxVisits: json['maxVisits'] is num ? (json['maxVisits'] as num).toInt() : null,
      visitsUsed: json['visitsUsed'] is num ? (json['visitsUsed'] as num).toInt() : 0,
      remainingVisits: json['remainingVisits'] is num ? (json['remainingVisits'] as num).toInt() : null,
      qrPayload: (json['qrPayload'] ?? 'heylane:vip-pass:${json['passNumber'] ?? ''}').toString(),
      nonTransferableNote: (json['nonTransferableNote'] ??
              'Non-transferable · Original holder OTP/ID verified at desk')
          .toString(),
    );
  }

  String get discountLabel {
    if (discountType.toUpperCase() == 'FLAT') {
      return '₹${discountValue.round()} OFF per visit';
    }
    final cap = maxDiscountPerVisit != null && maxDiscountPerVisit! > 0
        ? ' (up to ₹${maxDiscountPerVisit!.round()})'
        : '';
    return '${discountValue.toStringAsFixed(discountValue == discountValue.roundToDouble() ? 0 : 1)}% OFF per visit$cap';
  }
}

class VipPassProgressItem {
  final String businessId;
  final String businessName;
  final String passName;
  final double currentSpend;
  final double minSpendThreshold;
  final double remainingToUnlock;
  final int progressPct;
  final String discountType;
  final double discountValue;
  final int validityDays;

  const VipPassProgressItem({
    required this.businessId,
    required this.businessName,
    required this.passName,
    required this.currentSpend,
    required this.minSpendThreshold,
    required this.remainingToUnlock,
    required this.progressPct,
    required this.discountType,
    required this.discountValue,
    required this.validityDays,
  });

  factory VipPassProgressItem.fromJson(Map<String, dynamic> json) {
    return VipPassProgressItem(
      businessId: (json['businessId'] ?? '').toString(),
      businessName: (json['businessName'] ?? 'Hotel Partner').toString(),
      passName: (json['passName'] ?? 'Royal VIP Pass').toString(),
      currentSpend: _toDouble(json['currentSpend']),
      minSpendThreshold: _toDouble(json['minSpendThreshold']),
      remainingToUnlock: _toDouble(json['remainingToUnlock']),
      progressPct: json['progressPct'] is num ? (json['progressPct'] as num).toInt() : 0,
      discountType: (json['discountType'] ?? 'PERCENT').toString(),
      discountValue: _toDouble(json['discountValue']),
      validityDays: json['validityDays'] is num ? (json['validityDays'] as num).toInt() : 365,
    );
  }
}

class CustomerVipPassesPayload {
  final List<CustomerVipPassItem> passes;
  final List<VipPassProgressItem> progress;

  const CustomerVipPassesPayload({
    this.passes = const [],
    this.progress = const [],
  });
}

double _toDouble(dynamic value) {
  if (value is num) return value.toDouble();
  return double.tryParse((value ?? '0').toString()) ?? 0.0;
}

final customerVipPassesProvider = FutureProvider<CustomerVipPassesPayload>((ref) async {
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null || userId.isEmpty) {
    return const CustomerVipPassesPayload();
  }
  try {
    final res = await LaneChatApiClient.request('GET', '/customer/vip-passes');
    final body = res.data;
    final data = (body is Map && body['data'] is Map) ? body['data'] as Map : (body is Map ? body : const {});
    final rawPasses = data['passes'] is List ? data['passes'] as List : const [];
    final rawProgress = data['progress'] is List ? data['progress'] as List : const [];
    return CustomerVipPassesPayload(
      passes: rawPasses
          .whereType<Map>()
          .map((m) => CustomerVipPassItem.fromJson(Map<String, dynamic>.from(m)))
          .toList(),
      progress: rawProgress
          .whereType<Map>()
          .map((m) => VipPassProgressItem.fromJson(Map<String, dynamic>.from(m)))
          .toList(),
    );
  } catch (_) {
    return const CustomerVipPassesPayload();
  }
});
