/// Restaurant choices reuse the backend's existing business category IDs.
enum RestaurantType {
  restroCafe('Restro Cafe', 'CAFE'),
  restroHotel('Restro Hotel', 'HOTEL');

  const RestaurantType(this.label, this.categoryId);

  final String label;
  final String categoryId;

  bool matchesCategory(String? category) {
    final normalized = (category ?? '').trim().toUpperCase().replaceAll(
      RegExp(r'[\s_-]+'),
      '_',
    );
    return normalized == categoryId || normalized == 'RESTRO_$categoryId';
  }
}
