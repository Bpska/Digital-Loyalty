import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/reviews/presentation/reviews_controller.dart';

final class ReviewsScreen extends ConsumerStatefulWidget {
  const ReviewsScreen({required this.businessId, super.key});
  final String businessId;
  @override
  ConsumerState<ReviewsScreen> createState() => _ReviewsScreenState();
}

final class _ReviewsScreenState extends ConsumerState<ReviewsScreen> {
  int rating = 0;
  String? selected;
  bool loading = false;
  String? error;
  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final generation = ref.watch(reviewsControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.reviewBusiness)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (generation == null && selected == null) ...[
            Text(
              l10n.rateYourVisit,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                5,
                (index) => IconButton(
                  icon: Icon(
                    index < rating ? Icons.star : Icons.star_border,
                    color: Colors.amber,
                    size: 40,
                  ),
                  onPressed: loading
                      ? null
                      : () async {
                          setState(() => loading = true);
                          try {
                            await ref
                                .read(reviewsControllerProvider.notifier)
                                .generate(widget.businessId, index + 1);
                            setState(() => rating = index + 1);
                          } catch (_) {
                            setState(() => error = l10n.reviewGenerationFailed);
                          } finally {
                            if (mounted) setState(() => loading = false);
                          }
                        },
                ),
              ),
            ),
            if (loading) const Center(child: CircularProgressIndicator()),
            if (error != null)
              Text(error!, style: const TextStyle(color: Colors.red)),
          ],
          if (generation != null && selected == null) ...[
            Text(
              l10n.suggestedReviews(rating.toString()),
              style: Theme.of(context).textTheme.titleLarge,
            ),
            ...generation.suggestions.map(
              (item) => Card(
                child: ListTile(
                  title: Text(item.text),
                  trailing: FilledButton(
                    onPressed: () async {
                      await ref
                          .read(reviewsControllerProvider.notifier)
                          .select(item.text);
                      setState(() => selected = item.text);
                    },
                    child: Text(l10n.useThisReview),
                  ),
                ),
              ),
            ),
          ],
          if (selected != null) ...[
            _SelectedReview(
              text: selected!,
              url: generation?.business.googleReviewUrl,
              onClick: () =>
                  ref.read(reviewsControllerProvider.notifier).trackClick(),
            ),
          ],
        ],
      ),
    );
  }
}

final class _SelectedReview extends StatelessWidget {
  const _SelectedReview({
    required this.text,
    required this.url,
    required this.onClick,
  });
  final String text;
  final String? url;
  final VoidCallback onClick;
  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      children: [
        Text(
          l10n.reviewSelected,
          style: Theme.of(context).textTheme.titleLarge,
        ),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Text(
              '"$text"',
              style: const TextStyle(fontStyle: FontStyle.italic),
            ),
          ),
        ),
        OutlinedButton.icon(
          onPressed: () => Clipboard.setData(ClipboardData(text: text)),
          icon: const Icon(Icons.copy),
          label: Text(l10n.copyReview),
        ),
        FilledButton.icon(
          onPressed: () async {
            onClick();
            final target = Uri.tryParse(url ?? 'https://google.com');
            if (target != null) {
              await launchUrl(target, mode: LaunchMode.externalApplication);
            }
          },
          icon: const Icon(Icons.open_in_new),
          label: Text(l10n.openGoogleReviews),
        ),
      ],
    );
  }
}
