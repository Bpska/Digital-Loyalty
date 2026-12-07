import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';

class SavedPlaceRecord {
  final String id;
  final String businessId;
  final String branchId;
  final String name;
  final String category;
  final String? address;
  final String imageUrl;
  final String? phone;
  final bool saved;
  final bool favorite;
  final DateTime updatedAt;

  const SavedPlaceRecord({
    required this.id,
    required this.businessId,
    required this.branchId,
    required this.name,
    required this.category,
    this.address,
    this.imageUrl = '',
    this.phone,
    this.saved = false,
    this.favorite = false,
    required this.updatedAt,
  });

  SavedPlaceRecord copyWith({
    bool? saved,
    bool? favorite,
    DateTime? updatedAt,
  }) {
    return SavedPlaceRecord(
      id: id,
      businessId: businessId,
      branchId: branchId,
      name: name,
      category: category,
      address: address,
      imageUrl: imageUrl,
      phone: phone,
      saved: saved ?? this.saved,
      favorite: favorite ?? this.favorite,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'businessId': businessId,
        'branchId': branchId,
        'name': name,
        'category': category,
        'address': address,
        'imageUrl': imageUrl,
        'phone': phone,
        'saved': saved,
        'favorite': favorite,
        'updatedAt': updatedAt.toIso8601String(),
      };

  factory SavedPlaceRecord.fromJson(Map<String, dynamic> json) {
    return SavedPlaceRecord(
      id: (json['id'] ?? '').toString(),
      businessId: (json['businessId'] ?? '').toString(),
      branchId: (json['branchId'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      category: (json['category'] ?? '').toString(),
      address: json['address']?.toString(),
      imageUrl: (json['imageUrl'] ?? '').toString(),
      phone: json['phone']?.toString(),
      saved: json['saved'] == true,
      favorite: json['favorite'] == true,
      updatedAt: DateTime.tryParse((json['updatedAt'] ?? '').toString()) ??
          DateTime.now(),
    );
  }
}

class SavedPlacesStore {
  static const _storageKey = 'heylane_saved_places_v1';
  static const _uuid = Uuid();
  static final String _sessionId = _uuid.v4();
  static final DateTime _sessionStart = DateTime.now().toUtc();

  static Future<List<SavedPlaceRecord>> loadAll() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_storageKey);
      if (raw == null || raw.isEmpty) return const [];
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return decoded
          .whereType<Map>()
          .map((e) => SavedPlaceRecord.fromJson(Map<String, dynamic>.from(e)))
          .where((r) => r.saved || r.favorite)
          .toList()
        ..sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
    } catch (_) {
      return const [];
    }
  }

  static Future<void> _saveAll(List<SavedPlaceRecord> items) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final active = items.where((r) => r.saved || r.favorite).toList();
      await prefs.setString(
        _storageKey,
        jsonEncode(active.map((e) => e.toJson()).toList()),
      );
    } catch (_) {}
  }

  static Future<bool> toggleSaved(SavedPlaceRecord input) async {
    final items = [...await loadAll()];
    final idx = items.indexWhere((e) => e.id == input.id);
    final nextSaved = idx >= 0 ? !items[idx].saved : true;
    final updated = (idx >= 0 ? items[idx] : input).copyWith(
      saved: nextSaved,
      updatedAt: DateTime.now(),
    );
    if (idx >= 0) {
      items[idx] = updated;
    } else {
      items.insert(0, updated);
    }
    await _saveAll(items);
    _trackActivity(
      screenName: nextSaved ? 'place_saved' : 'place_unsaved',
      place: updated,
      action: nextSaved ? 'SAVED' : 'UNSAVED',
    );
    return nextSaved;
  }

  static Future<bool> toggleFavorite(SavedPlaceRecord input) async {
    final items = [...await loadAll()];
    final idx = items.indexWhere(
      (e) =>
          e.id == input.id ||
          (input.businessId.isNotEmpty && e.businessId == input.businessId),
    );
    final nextFav = idx >= 0 ? !items[idx].favorite : true;
    final updated = (idx >= 0 ? items[idx] : input).copyWith(
      favorite: nextFav,
      updatedAt: DateTime.now(),
    );
    if (idx >= 0) {
      items[idx] = updated;
    } else {
      items.insert(0, updated);
    }
    await _saveAll(items);
    try {
      final prefs = await SharedPreferences.getInstance();
      final key =
          'fav_place_${input.businessId.isNotEmpty ? input.businessId : (input.branchId.isNotEmpty ? input.branchId : input.name)}';
      await prefs.setBool(key, nextFav);
    } catch (_) {}
    _trackActivity(
      screenName: nextFav ? 'place_favorited' : 'place_unfavorited',
      place: updated,
      action: nextFav ? 'FAVORITED' : 'UNFAVORITED',
    );
    return nextFav;
  }

  static Future<void> _trackActivity({
    required String screenName,
    required SavedPlaceRecord place,
    required String action,
  }) async {
    final now = DateTime.now().toUtc().toIso8601String();
    try {
      await LaneChatApiClient.request(
        'POST',
        '/customer/activity/screens/batch',
        data: {
          'events': [
            {
              'eventId': _uuid.v4(),
              'clientSessionId': _sessionId,
              'sessionStartedAt': _sessionStart.toIso8601String(),
              'screenName': screenName,
              'enteredAt': now,
              'exitedAt': now,
              'activeDurationMs': 500,
              if (place.businessId.isNotEmpty) 'businessId': place.businessId,
              if (place.branchId.isNotEmpty) 'branchId': place.branchId,
              'metadata': {
                'action': action,
                'placeId': place.id,
                'placeName': place.name,
                'category': place.category,
              },
            },
          ],
        },
      );
    } catch (_) {}
  }
}
