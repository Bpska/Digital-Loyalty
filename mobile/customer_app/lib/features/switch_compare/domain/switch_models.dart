import 'package:scanloyal_customer/features/ordering/domain/menu_nutrition.dart';

class SwitchStory {
  final String headline;
  final List<String> cons;
  final List<String> pros;

  const SwitchStory({
    required this.headline,
    required this.cons,
    required this.pros,
  });

  factory SwitchStory.fromJson(Map<String, dynamic> json) {
    return SwitchStory(
      headline: json['headline']?.toString() ?? '',
      cons: (json['cons'] as List?)
              ?.map((e) => e.toString().trim())
              .where((s) => s.isNotEmpty)
              .toList() ??
          const [],
      pros: (json['pros'] as List?)
              ?.map((e) => e.toString().trim())
              .where((s) => s.isNotEmpty)
              .toList() ??
          const [],
    );
  }
}

class SwitchAlternative {
  final String id;
  final String name;
  final String thumbUrl;
  final double price;
  final double mrp;
  final String unit;

  const SwitchAlternative({
    required this.id,
    required this.name,
    required this.thumbUrl,
    required this.price,
    required this.mrp,
    required this.unit,
  });

  factory SwitchAlternative.fromJson(Map<String, dynamic> json) {
    return SwitchAlternative(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      thumbUrl: json['thumbUrl']?.toString() ?? '',
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      mrp: (json['mrp'] as num?)?.toDouble() ?? (json['price'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit']?.toString() ?? 'unit',
    );
  }
}

class SwitchProduct {
  final String id;
  final String businessId;
  final String businessName;
  final String? categoryId;
  final String categoryName;
  final String name;
  final String description;
  final String thumbUrl;
  final List<String> galleryImages;
  final double price;
  final double mrp;
  final String unit;
  final MenuNutrition? nutrition;
  final String servingSize;

  const SwitchProduct({
    required this.id,
    required this.businessId,
    required this.businessName,
    this.categoryId,
    required this.categoryName,
    required this.name,
    required this.description,
    required this.thumbUrl,
    required this.galleryImages,
    required this.price,
    required this.mrp,
    required this.unit,
    this.nutrition,
    this.servingSize = '',
  });

  factory SwitchProduct.fromJson(Map<String, dynamic> json) {
    final thumb = json['thumbUrl']?.toString() ?? json['imageUrl']?.toString() ?? '';
    final rawGallery = (json['galleryImages'] as List?)
            ?.map((e) => e.toString().trim())
            .where((s) => s.isNotEmpty)
            .toList() ??
        [];
    final gallery = rawGallery.isNotEmpty ? rawGallery : (thumb.isNotEmpty ? [thumb] : <String>[]);

    return SwitchProduct(
      id: json['id']?.toString() ?? json['itemId']?.toString() ?? '',
      businessId: json['businessId']?.toString() ?? '',
      businessName: json['businessName']?.toString() ?? '',
      categoryId: json['categoryId']?.toString(),
      categoryName: json['categoryName']?.toString() ?? json['category']?.toString() ?? 'Menu',
      name: json['name']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      thumbUrl: thumb,
      galleryImages: gallery,
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      mrp: (json['mrp'] as num?)?.toDouble() ?? (json['price'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit']?.toString() ?? 'unit',
      nutrition: MenuNutrition.fromJson(json['nutrition']),
      servingSize: json['servingSize']?.toString() ?? '',
    );
  }
}

class ProductSwitchResponse {
  final SwitchProduct product;
  final SwitchStory? switchStory;
  final List<SwitchAlternative> alternatives;
  final bool degraded;

  const ProductSwitchResponse({
    required this.product,
    this.switchStory,
    this.alternatives = const [],
    this.degraded = false,
  });

  factory ProductSwitchResponse.fromJson(Map<String, dynamic> json) {
    final rawProduct = json['product'] is Map
        ? Map<String, dynamic>.from(json['product'] as Map)
        : <String, dynamic>{};
    final rawStory = json['switchStory'];
    final rawAlts = json['alternatives'];

    return ProductSwitchResponse(
      product: SwitchProduct.fromJson(rawProduct),
      switchStory: rawStory is Map
          ? SwitchStory.fromJson(Map<String, dynamic>.from(rawStory))
          : null,
      alternatives: rawAlts is List
          ? rawAlts
              .whereType<Map>()
              .map((e) => SwitchAlternative.fromJson(Map<String, dynamic>.from(e)))
              .toList()
          : const [],
    );
  }
}

class SwitchCategoryItem {
  final String id;
  final String businessId;
  final String businessName;
  final String? categoryId;
  final String categoryName;
  final String name;
  final String thumbUrl;
  final double price;
  final double mrp;
  final String unit;
  final String switchHeadline;

  const SwitchCategoryItem({
    required this.id,
    required this.businessId,
    required this.businessName,
    this.categoryId,
    required this.categoryName,
    required this.name,
    required this.thumbUrl,
    required this.price,
    required this.mrp,
    required this.unit,
    required this.switchHeadline,
  });

  factory SwitchCategoryItem.fromJson(Map<String, dynamic> json) {
    return SwitchCategoryItem(
      id: json['id']?.toString() ?? '',
      businessId: json['businessId']?.toString() ?? '',
      businessName: json['businessName']?.toString() ?? '',
      categoryId: json['categoryId']?.toString(),
      categoryName: json['categoryName']?.toString() ?? 'Menu',
      name: json['name']?.toString() ?? '',
      thumbUrl: json['thumbUrl']?.toString() ?? '',
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      mrp: (json['mrp'] as num?)?.toDouble() ?? (json['price'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit']?.toString() ?? 'unit',
      switchHeadline: json['switchHeadline']?.toString() ?? '',
    );
  }
}

class SwitchCategoryPage {
  final List<SwitchCategoryItem> items;
  final int page;
  final int pageSize;
  final int total;
  final int totalPages;

  const SwitchCategoryPage({
    required this.items,
    required this.page,
    required this.pageSize,
    required this.total,
    required this.totalPages,
  });

  factory SwitchCategoryPage.fromJson(Map<String, dynamic> json) {
    final raw = json['items'];
    return SwitchCategoryPage(
      items: raw is List
          ? raw
              .whereType<Map>()
              .map((e) => SwitchCategoryItem.fromJson(Map<String, dynamic>.from(e)))
              .toList()
          : const [],
      page: (json['page'] as num?)?.toInt() ?? 1,
      pageSize: (json['pageSize'] as num?)?.toInt() ?? 20,
      total: (json['total'] as num?)?.toInt() ?? 0,
      totalPages: (json['totalPages'] as num?)?.toInt() ?? 1,
    );
  }
}
