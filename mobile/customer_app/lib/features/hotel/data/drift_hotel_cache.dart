import 'dart:convert';

import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/database/app_database.dart';
import 'package:scanloyal_customer/features/hotel/domain/hotel_models.dart';

final class DriftHotelCache {
  DriftHotelCache(this._database);

  final AppDatabase _database;

  static String propertiesKey(String? destination) =>
      'hotel:properties:${destination ?? "all"}.v1';

  Future<ResourceState<List<HotelProperty>>?> readProperties({String? destination}) async {
    final key = propertiesKey(destination);
    final entry = await _database.readCacheEntry(key);
    if (entry == null) return null;

    try {
      final list = (jsonDecode(entry.payload) as List<dynamic>).map((item) {
        final map = item as Map<String, dynamic>;
        return HotelProperty(
          id: map['id']?.toString() ?? '',
          name: map['name']?.toString() ?? '',
          city: map['city']?.toString() ?? '',
          address: map['address']?.toString() ?? '',
          tagline: map['tagline']?.toString() ?? '',
          starRating: (map['starRating'] as num?)?.toDouble() ?? 4.0,
          reviewScore: (map['reviewScore'] as num?)?.toDouble() ?? 4.5,
          reviewCount: map['reviewCount'] as int? ?? 100,
          startingPrice: (map['startingPrice'] as num?)?.toDouble() ?? 1999.0,
          amenities: (map['amenities'] as List<dynamic>?)?.cast<String>() ?? const [],
        );
      }).toList();

      final isFresh = CacheFreshnessPolicy.merchantOrHotel.isFresh(entry.updatedAt);
      final isExpired = CacheFreshnessPolicy.merchantOrHotel.isExpired(entry.updatedAt);

      return ResourceState<List<HotelProperty>>(
        data: list,
        status: list.isEmpty
            ? ResourceStatus.empty
            : isExpired
                ? ResourceStatus.stale
                : isFresh
                    ? ResourceStatus.fresh
                    : ResourceStatus.stale,
        lastUpdated: entry.updatedAt,
        isFromCache: true,
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> writeProperties({
    String? destination,
    required List<HotelProperty> properties,
  }) async {
    final key = propertiesKey(destination);
    final jsonList = properties.map((p) => {
      'id': p.id,
      'name': p.name,
      'city': p.city,
      'address': p.address,
      'tagline': p.tagline,
      'starRating': p.starRating,
      'reviewScore': p.reviewScore,
      'reviewCount': p.reviewCount,
      'startingPrice': p.startingPrice,
      'amenities': p.amenities,
    }).toList();

    await _database.writeCache(
      key,
      jsonEncode(jsonList),
      isPrivate: false,
      scope: 'hotel:properties',
    );
  }
}
