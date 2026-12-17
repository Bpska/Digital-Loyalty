import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/utils/time_format.dart';
import 'package:scanloyal_customer/features/nearby/data/drift_nearby_cache.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/lane_map_search.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';

final class NestNearbyRepository
    implements
        NearbyRepository,
        LaneMapsDirectoryRepository,
        LaneMapSearchRepository {
  NestNearbyRepository(this._api, this._cache);
  final ApiClient _api;
  final DriftNearbyCache _cache;

  @override
  Future<LaneMapResult> searchLaneMap(
    Map<String, Object?> request, {
    required Future<void> cancelled,
  }) async {
    final token = CancelToken();
    cancelled.then((_) => token.cancel());
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/customer/lane-maps/search',
      data: request,
      cancelToken: token,
    );
    final data = response.data!;
    List<NearbyBranch> parseSearchBranches(Object? values) => _parseBranches(
      (values as List)
          .whereType<Map>()
          .map(
            (row) => {
              ...row,
              'category': row['categoryKey'] == 'retail'
                  ? row['category']
                  : row['categoryKey'],
            },
          )
          .toList(),
    );
    return LaneMapResult(
      mode: data['mode'] as String,
      items: parseSearchBranches(data['items']),
      pins: parseSearchBranches(data['pins']),
      clusters: (data['clusters'] as List)
          .cast<Map<String, dynamic>>()
          .map(LaneMapCluster.fromJson)
          .toList(growable: false),
      nextCursor: data['nextCursor'] as String?,
    );
  }

  Map<String, dynamic> _sanitizeBranchJson(Map<String, dynamic> raw) {
    final copy = Map<String, dynamic>.from(raw);
    final timeFormat = (copy['openingHoursTimeFormat'] ?? copy['timeFormat'])?.toString().trim();
    if (timeFormat != null && timeFormat.isNotEmpty) {
      copy['openingHoursTimeFormat'] = timeFormat;
    }
    final oh = copy['openingHours'];
    if (oh is Map) {
      final dayNames = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ];
      final today = dayNames[DateTime.now().weekday - 1];
      final entry =
          oh[today] ?? oh[today.toLowerCase()] ?? oh['Monday'] ?? oh['monday'];
      if (entry is Map) {
        copy['openingHours'] = entry['closed'] == true
            ? 'Closed today'
            : formatBusinessHours(
                '${entry['open'] ?? '07:00'} – ${entry['close'] ?? '23:00'}',
                timeFormat: timeFormat,
              );
      } else {
        copy['openingHours'] = null;
      }
    }
    final icons = copy['icons'];
    if (icons is Map) {
      copy['icons'] = icons.map(
        (k, v) => MapEntry(k.toString(), v?.toString() ?? ''),
      );
    } else {
      copy['icons'] = <String, String>{};
    }
    copy['address'] = copy['address']?.toString() ?? '';
    copy['branchName'] = copy['branchName']?.toString() ?? '';
    copy['businessName'] = copy['businessName']?.toString() ?? '';
    if (copy['latitude'] == null || copy['longitude'] == null) {
      copy['latitude'] = 0.0;
      copy['longitude'] = 0.0;
      copy['isEstimatedLocation'] = true;
    }
    if (copy['vibeTags'] case final List tags) {
      copy['vibeTags'] = tags.whereType<String>().toList();
    }
    if (copy['coverPhotos'] case final List photos) {
      copy['coverPhotos'] = photos.whereType<String>().toList();
    }
    for (final key in [
      'phone',
      'coverUrl',
      'logoUrl',
      'tagline',
      'description',
      'featuredQuote',
      'offerText',
      'offerPrice',
      'category',
    ]) {
      if (copy[key] != null && copy[key] is! String) copy[key] = null;
    }
    return copy;
  }

  List<NearbyBranch> _parseBranches(Object? items) {
    if (items is! List) return [];
    final branches = <NearbyBranch>[];
    for (final item in items.whereType<Map>()) {
      try {
        branches.add(
          NearbyBranch.fromJson(
            _sanitizeBranchJson(Map<String, dynamic>.from(item)),
          ),
        );
      } on TypeError {
        // An unreadable record should leave the rest of the directory usable.
      }
    }
    return branches;
  }

  @override
  Future<NearbySnapshot> loadDirectory({
    double? latitude,
    double? longitude,
  }) async {
    final branches = <String, NearbyBranch>{};
    String? cursor = 'branches';
    do {
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/nearby-branches',
        queryParameters: {
          'directoryPage': cursor,
          'limit': 100,
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
        },
      );
      final data = response.data;
      if (data == null || !data.containsKey('nextCursor')) {
        throw const FormatException('Lane Maps directory is unavailable');
      }
      for (final branch in _parseBranches(data['items'])) {
        branches[branch.id] = branch;
      }
      cursor = data['nextCursor'] as String?;
    } while (cursor != null);
    return NearbySnapshot(
      branches: branches.values.toList(),
      updatedAt: DateTime.now(),
    );
  }

  @override
  Future<NearbySnapshot> load({
    double? latitude,
    double? longitude,
    double? north,
    double? south,
    double? east,
    double? west,
    bool forceRefresh = false,
  }) async {
    try {
      final response = await _api.dio.get<Map<String, dynamic>>(
        '/customer/nearby-branches',
        queryParameters: {
          if (latitude != null) 'latitude': latitude,
          if (longitude != null) 'longitude': longitude,
          if (north != null) 'north': north,
          if (south != null) 'south': south,
          if (east != null) 'east': east,
          if (west != null) 'west': west,
          'limit': 100,
        },
      );
      final result = NearbySnapshot(
        branches: _parseBranches(
          response.data?['items'] ?? response.data?['data'],
        ),
        updatedAt: DateTime.now(),
      );
      await _cache.write(result);
      return result;
    } on DioException {
      if (north != null || south != null || east != null || west != null) {
        rethrow;
      }
      final cached = await _cache.read();
      if (cached != null) return cached;
      rethrow;
    }
  }
}
