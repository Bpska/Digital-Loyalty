final class SalonServiceMedia {
  final String url;
  final String kind;
  final String name;
  const SalonServiceMedia({
    required this.url,
    required this.kind,
    this.name = '',
  });
  factory SalonServiceMedia.fromJson(Map<String, dynamic> json) =>
      SalonServiceMedia(
        url: (json['url'] ?? '').toString(),
        kind: json['kind'] == 'VIDEO' ? 'VIDEO' : 'IMAGE',
        name: (json['name'] ?? '').toString(),
      );
}

final class SalonServiceModel {
  final String id, name, category, gender, description;
  final int durationMinutes;
  final double price;
  final List<String> includedItems;
  final String? popularityBadge;
  final List<SalonServiceMedia> media;
  const SalonServiceModel({
    required this.id,
    required this.name,
    required this.category,
    required this.gender,
    required this.durationMinutes,
    required this.price,
    required this.description,
    required this.includedItems,
    this.popularityBadge,
    this.media = const [],
  });
  factory SalonServiceModel.fromJson(
    Map<String, dynamic> json,
  ) => SalonServiceModel(
    id: (json['id'] ?? '').toString(),
    name: (json['name'] ?? '').toString(),
    category: (json['category'] ?? '').toString(),
    gender: (json['gender'] ?? 'Unisex').toString(),
    durationMinutes: num.tryParse('${json['durationMinutes']}')?.toInt() ?? 0,
    price: double.tryParse('${json['payableAmount'] ?? json['price']}') ?? 0,
    description: (json['description'] ?? '').toString(),
    includedItems:
        (json['includedItems'] is List ? json['includedItems'] as List : [])
            .map((e) => e.toString())
            .toList(),
    popularityBadge: json['popularityBadge']?.toString(),
    media: (json['media'] is List ? json['media'] as List : [])
        .whereType<Map>()
        .map((e) => SalonServiceMedia.fromJson(Map<String, dynamic>.from(e)))
        .where((e) => e.url.isNotEmpty)
        .toList(),
  );
}

final class SalonStylistModel {
  final String id;
  final String name;
  final String role;
  final String experience;
  final double rating;
  final String avatarEmoji;
  final List<String> specialties;

  const SalonStylistModel({
    required this.id,
    required this.name,
    required this.role,
    required this.experience,
    required this.rating,
    required this.avatarEmoji,
    required this.specialties,
  });
}

final class SalonModel {
  final String id;
  final String name;
  final String category;
  final String genderTarget;
  final String area;
  final String city;
  final String address;
  final String phone;
  final double rating;
  final int reviewsCount;
  final double distanceKm;
  final String openTiming;
  final bool isOpen;
  final String coverUrl;
  final List<String> tags;
  final String offerBadge;
  final String loyaltyPerk;
  final List<SalonServiceModel> services;
  final List<SalonStylistModel> stylists;

  const SalonModel({
    required this.id,
    required this.name,
    required this.category,
    required this.genderTarget,
    required this.area,
    required this.city,
    required this.address,
    required this.phone,
    required this.rating,
    required this.reviewsCount,
    required this.distanceKm,
    required this.openTiming,
    required this.isOpen,
    required this.coverUrl,
    required this.tags,
    required this.offerBadge,
    required this.loyaltyPerk,
    required this.services,
    required this.stylists,
  });
}
