import 'package:flutter/material.dart';

class ExploreMerchant {
  final String id;
  final String name;
  final String category;
  final String area;
  final String city;
  final double rating;
  final int reviewsCount;
  final double distanceKm;
  final String openTiming;
  final bool isOpen;
  final String coverUrl;
  final IconData icon;
  final int activeOffersCount;
  final String stampProgress; // e.g. "7/10"
  final int stampsCollected;
  final int totalStamps;
  final String stampRewardTitle;
  final String highlightOfferTitle;
  final String highlightOfferSubtitle;
  final String offerBadge;
  final double mapX; // 0.0 to 1.0 relative coords on map canvas
  final double mapY; // 0.0 to 1.0 relative coords on map canvas
  final Color pinColor;

  const ExploreMerchant({
    required this.id,
    required this.name,
    required this.category,
    required this.area,
    required this.city,
    required this.rating,
    required this.reviewsCount,
    required this.distanceKm,
    required this.openTiming,
    required this.isOpen,
    required this.coverUrl,
    required this.icon,
    required this.activeOffersCount,
    required this.stampProgress,
    required this.stampsCollected,
    required this.totalStamps,
    required this.stampRewardTitle,
    required this.highlightOfferTitle,
    required this.highlightOfferSubtitle,
    required this.offerBadge,
    required this.mapX,
    required this.mapY,
    required this.pinColor,
  });
}

class ExploreCityHub {
  final String name;
  final String subAreas;
  final String partnerCount;
  final String topSpot;

  const ExploreCityHub({
    required this.name,
    required this.subAreas,
    required this.partnerCount,
    required this.topSpot,
  });
}
