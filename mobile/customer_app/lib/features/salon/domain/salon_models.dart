final class SalonServiceModel {
  final String id;
  final String name;
  final String category;
  final String gender;
  final int durationMinutes;
  final double price;
  final double offerPrice;
  final String description;
  final List<String> includedItems;
  final String? popularityBadge;
  final String? imageUrl;

  const SalonServiceModel({
    required this.id,
    required this.name,
    required this.category,
    required this.gender,
    required this.durationMinutes,
    required this.price,
    required this.offerPrice,
    required this.description,
    required this.includedItems,
    this.popularityBadge,
    this.imageUrl,
  });

  factory SalonServiceModel.fromJson(Map<String, dynamic> json) {
    final price = (json['price'] as num).toDouble();
    return SalonServiceModel(
      id: json['id'] as String,
      name: json['name'] as String,
      category: json['category'] as String,
      gender: json['gender'] as String,
      durationMinutes: (json['durationMinutes'] as num).toInt(),
      price: price,
      offerPrice: (json['offerPrice'] as num?)?.toDouble() ?? price,
      description: json['description'] as String? ?? '',
      includedItems:
          (json['includedItems'] as List?)?.whereType<String>().toList() ??
          const [],
      popularityBadge: json['popularityBadge'] as String?,
      imageUrl: json['imageUrl'] as String?,
    );
  }

  double get discountPercent =>
      price > 0 ? ((price - offerPrice) / price * 100).roundToDouble() : 0;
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
