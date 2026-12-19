import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';

class HomeTabPlaceholderScreen extends ConsumerWidget {
  final ScrollController scrollController;

  const HomeTabPlaceholderScreen({super.key, required this.scrollController});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stream = ref.watch(dashboardResourceProvider);
    void retry() {
      ref.invalidate(dashboardResourceProvider);
      ref.invalidate(nearbyControllerProvider);
    }

    return stream.when(
      loading: () => HomeScreen(
        scrollController: scrollController,
        isLoading: true,
        onRetry: retry,
      ),
      error: (err, _) => HomeScreen(
        scrollController: scrollController,
        errorMessage: 'Could not update your account. Please try again.',
        onRetry: retry,
      ),
      data: (state) => HomeScreen(
        scrollController: scrollController,
        customerName: state.data?.customerName,
        coupons: state.data?.coupons ?? const [],
        rewards: state.data?.rewards ?? const [],
        recentVisits: state.data?.recentVisits ?? const [],
        hasUpcomingBooking: state.data?.recentVisits.isNotEmpty ?? false,
        isLoading: state.isLoading,
        isOffline: state.isOffline,
        errorMessage: state.errorMessage,
        onRetry: retry,
      ),
    );
  }
}
