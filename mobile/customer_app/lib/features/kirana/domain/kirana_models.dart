final class KiranaProductModel {
  final String id;
  final String businessId;
  final String name;
  final String brand;
  final String category;
  final String packSize;
  final double mrp;
  final double sellingPrice;
  final String unit;
  final bool inStock;

  const KiranaProductModel({
    required this.id,
    required this.businessId,
    required this.name,
    required this.brand,
    this.category = 'Grocery & Staples',
    this.packSize = '1 Unit',
    required this.mrp,
    required this.sellingPrice,
    required this.unit,
    required this.inStock,
  });

  double get discountPercent => mrp > sellingPrice ? ((mrp - sellingPrice) / mrp * 100).roundToDouble() : 0;
}

final class KiranaStoreModel {
  final String id;
  final String name;
  final String slug;
  final String category;
  final String tagline;
  final String area;
  final String city;
  final String address;
  final String phone;
  final String branchName;
  final double rating;
  final int reviewsCount;
  final double distanceKm;
  final String openTiming;
  final bool isOpen;
  final String coverUrl;
  final List<String> tags;
  final String offerBadge;
  final String loyaltyPerk;
  final int totalItems;

  const KiranaStoreModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.category,
    required this.tagline,
    required this.area,
    required this.city,
    required this.address,
    required this.phone,
    required this.branchName,
    required this.rating,
    required this.reviewsCount,
    required this.distanceKm,
    required this.openTiming,
    required this.isOpen,
    required this.coverUrl,
    required this.tags,
    required this.offerBadge,
    required this.loyaltyPerk,
    required this.totalItems,
  });
}
