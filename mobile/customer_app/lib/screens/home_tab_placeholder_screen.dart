import 'package:flutter/material.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';

/// HomeTabPlaceholderScreen delegating to the production HomeScreen
class HomeTabPlaceholderScreen extends StatelessWidget {
  final ScrollController scrollController;

  const HomeTabPlaceholderScreen({
    super.key,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return HomeScreen(
      scrollController: scrollController,
      hasUpcomingBooking: true, // Set to false to verify 07b-home-no-booking.png
    );
  }
}
