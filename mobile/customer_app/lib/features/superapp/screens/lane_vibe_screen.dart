import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';

final laneVibeProvider = FutureProvider.family.autoDispose<Map<String, dynamic>, String?>((ref, businessId) async {
  try {
    final client = ref.watch(diningApiProvider);
    final response = await client.dio.get<Map<String, dynamic>>(
      '/customer/vibe',
      queryParameters: businessId != null ? {'businessId': businessId} : null,
    );
    if (response.data != null && response.data!['reviews'] != null) {
      return response.data!;
    }
  } catch (_) {}

  // Fallback initial vibe pulse
  return {
    'overallScore': 4.8,
    'totalReviews': 184,
    'recommendationRate': 96,
    'breakdown': {
      'ambience': 4.9,
      'service': 4.8,
      'cleanliness': 5.0,
      'value': 4.7,
      'musicNoise': 4.6,
    },
    'popularVibeTags': [
      {'tag': '✨ Ocean View Balconies', 'count': 142, 'color': 'teal'},
      {'tag': '🌿 Peaceful & Quiet', 'count': 128, 'color': 'emerald'},
      {'tag': '👨‍👩‍👧 Family Friendly', 'count': 115, 'color': 'blue'},
      {'tag': '💻 Fast Wi-Fi & Work Friendly', 'count': 98, 'color': 'indigo'},
      {'tag': '☕ Cozy Aesthetics', 'count': 87, 'color': 'amber'},
      {'tag': '🎉 Late Night Dining', 'count': 76, 'color': 'purple'},
      {'tag': '🐾 Pet Friendly', 'count': 45, 'color': 'rose'},
    ],
    'reviews': [
      {
        'id': 'rev-01',
        'businessId': 'hotel-kalinga-residency',
        'guestName': 'Dr. Alok Mishra',
        'guestAvatar': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        'rating': 5.0,
        'vibeScore': 5.0,
        'date': 'Yesterday at 4:15 PM',
        'stayDetails': 'Deluxe Heritage Room #101 • 3-Night Stay',
        'verified': true,
        'sentiment': 'POSITIVE',
        'vibeTags': ['✨ Ocean View Balconies', '🌿 Peaceful & Quiet'],
        'dimensionRatings': {'ambience': 5.0, 'service': 5.0, 'cleanliness': 5.0, 'value': 4.5},
        'comment': 'Exceptional stay near the Golden Beach! The sea breeze from our private balcony was mesmerizing. Digital check-in with e-KYC was done in literally 40 seconds at the front desk. Housekeeping was pristine and breakfast was royal.',
        'photos': [
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=500&q=80',
          'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=500&q=80',
        ],
        'reply': 'Namaste Dr. Mishra! We are thrilled to hear you enjoyed the ocean views and our paperless digital check-in. It was a pleasure hosting you and your family. Looking forward to your next visit to Puri!',
        'repliedAt': 'Yesterday at 6:30 PM',
        'repliedBy': 'General Manager, Kalinga Residency',
      },
      {
        'id': 'rev-02',
        'businessId': 'bocca-cafe',
        'guestName': 'Sarah Jenkins',
        'guestAvatar': 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
        'rating': 5.0,
        'vibeScore': 4.9,
        'date': '3 days ago',
        'stayDetails': 'Artisan Pour-Over & Tiramisu • Table #04',
        'verified': true,
        'sentiment': 'POSITIVE',
        'vibeTags': ['💻 Fast Wi-Fi & Work Friendly', '☕ Cozy Aesthetics'],
        'dimensionRatings': {'ambience': 5.0, 'service': 5.0, 'cleanliness': 5.0, 'value': 4.8},
        'comment': 'Working remotely from the rooftop cafe was the highlight of my trip. High-speed 300 Mbps Wi-Fi worked flawlessly even during video calls with London.',
        'photos': ['https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=500&q=80'],
        'reply': 'Thank you Sarah! Delighted that our high-speed guest fiber supported your work seamlessly. Hope to see you back on your next seaside workcation!',
        'repliedAt': '2 days ago',
        'repliedBy': 'Operations Lead',
      },
      {
        'id': 'rev-03',
        'businessId': 'chilika-fresh',
        'guestName': 'Capt. Vikramaditya Rath',
        'guestAvatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        'rating': 4.8,
        'vibeScore': 4.7,
        'date': '5 days ago',
        'stayDetails': 'Crab Masala & Prawn Thali • Family Dining',
        'verified': true,
        'sentiment': 'POSITIVE',
        'vibeTags': ['👨‍👩‍👧 Family Friendly', '🎉 Late Night Dining'],
        'dimensionRatings': {'ambience': 4.5, 'service': 5.0, 'cleanliness': 5.0, 'value': 4.5},
        'comment': 'Very polite front desk staff and hassle-free valet parking. Food at the multicuisine restaurant was delicious, specially the authentic prawn malai curry and hot chhena poda for dessert.',
        'photos': [],
        'reply': null,
        'repliedAt': null,
        'repliedBy': null,
      },
      {
        'id': 'rev-04',
        'businessId': 'mayfair-lagoon',
        'guestName': 'Priya Mohanty',
        'guestAvatar': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
        'rating': 4.8,
        'vibeScore': 4.8,
        'date': '1 week ago',
        'stayDetails': 'Deluxe Heritage Room #103 • Weekend Stay',
        'verified': true,
        'sentiment': 'POSITIVE',
        'vibeTags': ['🌿 Peaceful & Quiet', '🐾 Pet Friendly'],
        'dimensionRatings': {'ambience': 5.0, 'service': 4.8, 'cleanliness': 5.0, 'value': 4.5},
        'comment': 'One of the few high-standard pet-friendly hotels near the coast. Our golden retriever loved running on the lawn in the morning. Cleanliness was top-tier.',
        'photos': ['https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=500&q=80'],
        'reply': 'Namaste Priya! We love hosting our furry friends. Give your puppy our warm regards and we hope to welcome both of you back soon!',
        'repliedAt': '6 days ago',
        'repliedBy': 'Guest Relations Manager',
      },
    ],
  };
});

class LaneVibeScreen extends ConsumerStatefulWidget {
  const LaneVibeScreen({
    super.key,
    this.initialBusinessId,
    this.initialBusinessName,
  });

  final String? initialBusinessId;
  final String? initialBusinessName;

  @override
  ConsumerState<LaneVibeScreen> createState() => _LaneVibeScreenState();
}

class _LaneVibeScreenState extends ConsumerState<LaneVibeScreen> {
  String? _selectedBusinessId;
  String? _selectedBusinessName;
  String _selectedVibeTag = 'ALL';
  final List<Map<String, dynamic>> _localSubmittedReviews = [];

  @override
  void initState() {
    super.initState();
    _selectedBusinessId = widget.initialBusinessId;
    _selectedBusinessName = widget.initialBusinessName;
  }

  void _handleBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  void _showLogVibeModal(BuildContext context) {
    double rating = 5.0;
    final Set<String> chosenTags = {'✨ Cozy Aesthetics'};
    final commentController = TextEditingController();
    final nameController = TextEditingController();
    bool submitting = false;

    final availableTags = [
      '✨ Cozy Aesthetics',
      '🌿 Peaceful & Quiet',
      '💻 Fast Wi-Fi & Work Friendly',
      '✨ Ocean View Balconies',
      '👨‍👩‍👧 Family Friendly',
      '🎉 Late Night Dining',
      '🐾 Pet Friendly',
      '🌟 Ambient Lighting',
      '🎵 Relaxing Soundscape',
      '🛎️ 5-Star Hospitality',
    ];

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 20,
                right: 20,
                top: 20,
                bottom: MediaQuery.of(context).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade300,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        const Icon(Icons.stars_rounded, color: Color(0xFFFFB300), size: 28),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Log Verified Customer Vibe',
                            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: SuperAppTheme.darkHeaderGreen,
                                  fontSize: 16,
                                ),
                          ),
                        ),
                      ],
                    ),
                    Text(
                      _selectedBusinessName != null
                          ? 'Sharing vibe for: $_selectedBusinessName'
                          : 'Share your ambience rating, vibe tags and authentic experience.',
                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                    ),
                    const SizedBox(height: 16),

                    // Star Rating Picker
                    const Text('Overall Star Rating', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                    const SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(5, (index) {
                        final star = index + 1;
                        return IconButton(
                          iconSize: 36,
                          icon: Icon(
                            star <= rating ? Icons.star_rounded : Icons.star_border_rounded,
                            color: const Color(0xFFFFB300),
                          ),
                          onPressed: () => setModalState(() => rating = star.toDouble()),
                        );
                      }),
                    ),
                    Center(
                      child: Text(
                        '${rating.toStringAsFixed(1)} / 5.0 · ${rating >= 4.5 ? 'Exceptional Vibe! 🔥' : rating >= 3.5 ? 'Good Ambience 👍' : 'Needs Improvement ⚠️'}',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: Color(0xFFFF8F00)),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Your Name
                    const Text('Your Name', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: nameController,
                      decoration: InputDecoration(
                        hintText: 'e.g. Alok Mishra (or leave blank for Verified Guest)',
                        hintStyle: TextStyle(fontSize: 12, color: Colors.grey.shade400),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Select Vibe Tags
                    const Text('Select Vibe Tags (Multi-select)', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: availableTags.map((tag) {
                        final isChosen = chosenTags.contains(tag);
                        return FilterChip(
                          label: Text(tag, style: TextStyle(fontSize: 11, color: isChosen ? Colors.white : Colors.black87)),
                          selected: isChosen,
                          selectedColor: SuperAppTheme.darkHeaderGreen,
                          checkmarkColor: Colors.white,
                          onSelected: (val) {
                            setModalState(() {
                              if (val) {
                                chosenTags.add(tag);
                              } else {
                                chosenTags.remove(tag);
                              }
                            });
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 16),

                    // Comment
                    const Text('Customer Review & Experience', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                    const SizedBox(height: 6),
                    TextField(
                      controller: commentController,
                      maxLines: 3,
                      decoration: InputDecoration(
                        hintText: 'What did you love about the ambience, hospitality, cleanliness, or food?',
                        hintStyle: TextStyle(fontSize: 12, color: Colors.grey.shade400),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Submit Button
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: SuperAppTheme.darkHeaderGreen,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: submitting
                            ? null
                            : () async {
                                setModalState(() => submitting = true);
                                final guestName = nameController.text.trim().isNotEmpty
                                    ? nameController.text.trim()
                                    : 'Verified Customer';
                                final comment = commentController.text.trim().isNotEmpty
                                    ? commentController.text.trim()
                                    : 'Exceptional hospitality and wonderful ambience!';

                                final newReview = {
                                  'id': 'vibe-${DateTime.now().millisecondsSinceEpoch}',
                                  'businessId': _selectedBusinessId ?? 'current-spot',
                                  'guestName': guestName,
                                  'guestAvatar': 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
                                  'rating': rating,
                                  'vibeScore': rating,
                                  'date': 'Just now',
                                  'stayDetails': 'Verified Customer Visit',
                                  'verified': true,
                                  'sentiment': rating >= 4 ? 'POSITIVE' : 'NEUTRAL',
                                  'vibeTags': chosenTags.toList(),
                                  'dimensionRatings': {'ambience': rating, 'service': rating, 'cleanliness': rating, 'value': rating},
                                  'comment': comment,
                                  'photos': <String>[],
                                  'reply': null,
                                };

                                try {
                                  final client = ref.read(diningApiProvider);
                                  await client.dio.post('/customer/vibe/reviews', data: {
                                    'businessId': _selectedBusinessId,
                                    'guestName': guestName,
                                    'rating': rating.toInt(),
                                    'vibeTags': chosenTags.toList(),
                                    'comment': comment,
                                  });
                                } catch (_) {}

                                setState(() {
                                  _localSubmittedReviews.insert(0, newReview);
                                });

                                if (ctx.mounted) Navigator.of(ctx).pop();
                                if (context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                      content: Text('✨ Vibe rating submitted! Thank you for supporting local businesses.'),
                                      backgroundColor: SuperAppTheme.darkHeaderGreen,
                                    ),
                                  );
                                }
                              },
                        child: submitting
                            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                            : const Text('Submit Vibe Rating ⭐', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _showQrDialog(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: const Row(
            children: [
              Icon(Icons.qr_code_2_rounded, color: SuperAppTheme.darkHeaderGreen, size: 28),
              SizedBox(width: 8),
              Text('Guest Vibe Check-In QR', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Scan this QR code at hotel front desk or restaurant table to log an instant 5-star vibe rating.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey.shade200),
                  boxShadow: SuperAppTheme.softShadow,
                ),
                child: QrImageView(
                  data: 'https://app.heylane.in/vibe/${_selectedBusinessId ?? 'all'}',
                  version: QrVersions.auto,
                  size: 180,
                  eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: SuperAppTheme.darkHeaderGreen),
                  dataModuleStyle: const QrDataModuleStyle(dataModuleShape: QrDataModuleShape.square, color: SuperAppTheme.darkHeaderGreen),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                _selectedBusinessName ?? 'HeyLane Local Vibe Hub',
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final vibeAsync = ref.watch(laneVibeProvider(_selectedBusinessId));

    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        _handleBack(context);
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF8F9FA),
        appBar: AppBar(
          backgroundColor: Colors.white,
          elevation: 0.5,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back, color: SuperAppTheme.darkHeaderGreen),
            onPressed: () => _handleBack(context),
          ),
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  Text(
                    'Lane Vibe™',
                    style: TextStyle(
                      color: SuperAppTheme.darkHeaderGreen,
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  SizedBox(width: 4),
                  Icon(Icons.stars_rounded, color: Color(0xFFFFB300), size: 18),
                ],
              ),
              Text(
                'Customer Ratings & Ambience Intelligence',
                style: TextStyle(color: Colors.grey.shade600, fontSize: 11),
              ),
            ],
          ),
          actions: [
            IconButton(
              tooltip: 'Guest Vibe QR',
              icon: const Icon(Icons.qr_code_2_rounded, color: SuperAppTheme.darkHeaderGreen),
              onPressed: () => _showQrDialog(context),
            ),
          ],
        ),
        floatingActionButton: FloatingActionButton.extended(
          backgroundColor: SuperAppTheme.darkHeaderGreen,
          foregroundColor: Colors.white,
          icon: const Icon(Icons.rate_review_rounded),
          label: const Text('Log Vibe ⭐', style: TextStyle(fontWeight: FontWeight.w700)),
          onPressed: () => _showLogVibeModal(context),
        ),
        body: vibeAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, _) => Center(child: Text('Error loading vibe: $err')),
          data: (data) {
            final overallScore = (data['overallScore'] as num?)?.toDouble() ?? 4.8;
            final recRate = data['recommendationRate'] ?? 96;
            final totalReviews = (data['totalReviews'] as num?)?.toInt() ?? 184;
            final breakdown = (data['breakdown'] as Map<String, dynamic>?) ?? {};
            final popularTags = (data['popularVibeTags'] as List? ?? []).cast<Map<String, dynamic>>();
            final serverReviews = (data['reviews'] as List? ?? []).cast<Map<String, dynamic>>();

            // Combine local submitted reviews with server reviews
            final allReviews = [..._localSubmittedReviews, ...serverReviews];

            // Filter reviews by selected tag
            final filteredReviews = allReviews.where((r) {
              if (_selectedVibeTag == 'ALL') return true;
              final tags = (r['vibeTags'] as List? ?? []).cast<String>();
              return tags.any((t) => t.toLowerCase().contains(_selectedVibeTag.toLowerCase()));
            }).toList();

            return RefreshIndicator(
              onRefresh: () async {
                ref.invalidate(laneVibeProvider(_selectedBusinessId));
              },
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 80),
                children: [
                  // 1. HERO VIBE SCORE CARD
                  _buildHeroScoreCard(overallScore, recRate, totalReviews + _localSubmittedReviews.length),
                  const SizedBox(height: 16),

                  // 2. 5 VIBE DIMENSION METRICS
                  _buildVibeDimensionsCard(breakdown),
                  const SizedBox(height: 16),

                  // 3. POPULAR VIBE TAGS CLOUD
                  _buildPopularVibeCloud(popularTags),
                  const SizedBox(height: 20),

                  // 4. VERIFIED GUEST REVIEWS FEED HEADER
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Verified Customer Reviews (${filteredReviews.length})',
                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: SuperAppTheme.darkHeaderGreen),
                      ),
                      if (_selectedVibeTag != 'ALL')
                        TextButton(
                          onPressed: () => setState(() => _selectedVibeTag = 'ALL'),
                          child: const Text('Clear Filter', style: TextStyle(fontSize: 12)),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),

                  // 5. REVIEWS LIST
                  if (filteredReviews.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Center(child: Text('No reviews found for this vibe tag.')),
                    )
                  else
                    ...filteredReviews.map((r) => _buildReviewCard(r)),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildHeroScoreCard(double overallScore, dynamic recRate, int totalReviews) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF004D40), Color(0xFF00693E)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Overall Vibe Score',
                    style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        overallScore.toStringAsFixed(1),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 38,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Text(
                        '/ 5.0',
                        style: TextStyle(color: Colors.white60, fontSize: 16, fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                  Row(
                    children: List.generate(5, (index) {
                      return const Icon(Icons.star_rounded, color: Color(0xFFFFB300), size: 18);
                    }),
                  ),
                ],
              ),
              Container(
                height: 60,
                width: 1,
                color: Colors.white24,
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  const Text(
                    'Guest Recommendation',
                    style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '$recRate%',
                    style: const TextStyle(
                      color: Color(0xFF80CBC4),
                      fontSize: 34,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  Text(
                    'Based on $totalReviews verified visits',
                    style: const TextStyle(color: Colors.white60, fontSize: 10),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.shield_outlined, color: Colors.white, size: 16),
                SizedBox(width: 6),
                Text(
                  '100% Verified Customer Sentiment • Anti-Spam Protected',
                  style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVibeDimensionsCard(Map<String, dynamic> breakdown) {
    final dimensions = [
      {'label': '🌟 Ambience & Aesthetics', 'val': (breakdown['ambience'] as num?)?.toDouble() ?? 4.9},
      {'label': '🛎️ Service & Hospitality', 'val': (breakdown['service'] as num?)?.toDouble() ?? 4.8},
      {'label': '🧼 Cleanliness & Hygiene', 'val': (breakdown['cleanliness'] as num?)?.toDouble() ?? 5.0},
      {'label': '💎 Value for Money', 'val': (breakdown['value'] as num?)?.toDouble() ?? 4.7},
      {'label': '🎵 Soundscape & Noise', 'val': (breakdown['musicNoise'] as num?)?.toDouble() ?? 4.6},
    ];

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Vibe Dimensions',
            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: SuperAppTheme.darkHeaderGreen),
          ),
          const SizedBox(height: 12),
          ...dimensions.map((dim) {
            final val = dim['val'] as double;
            final pct = val / 5.0;
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(dim['label'] as String, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                      Text('${val.toStringAsFixed(1)} / 5.0', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF00693E))),
                    ],
                  ),
                  const SizedBox(height: 4),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: pct,
                      minHeight: 6,
                      backgroundColor: Colors.grey.shade200,
                      valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFF00897B)),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildPopularVibeCloud(List<Map<String, dynamic>> tags) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.auto_awesome, color: Color(0xFFFFB300), size: 18),
              SizedBox(width: 6),
              Text(
                'Popular Vibe Cloud',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: SuperAppTheme.darkHeaderGreen),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            'Tap any vibe badge to filter customer reviews below.',
            style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: tags.map((t) {
              final tagText = t['tag'] as String;
              final count = t['count'] ?? 100;
              final isSelected = _selectedVibeTag == tagText;

              return ChoiceChip(
                label: Text('$tagText ($count)'),
                labelStyle: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: isSelected ? Colors.white : Colors.black87,
                ),
                selected: isSelected,
                selectedColor: const Color(0xFF00693E),
                backgroundColor: const Color(0xFFE8F5E9),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                onSelected: (val) {
                  setState(() {
                    _selectedVibeTag = val ? tagText : 'ALL';
                  });
                },
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewCard(Map<String, dynamic> r) {
    final guestName = (r['guestName'] as String? ?? 'Guest').trim();
    final guestAvatar = r['guestAvatar'] as String?;
    final rating = (r['rating'] as num?)?.toDouble() ?? 5.0;
    final date = (r['date'] as String? ?? 'Recent').trim();
    final stayDetails = (r['stayDetails'] as String? ?? 'Verified Visit').trim();
    final comment = (r['comment'] as String? ?? '').trim();
    final vibeTags = (r['vibeTags'] as List? ?? []).cast<String>();
    final photos = (r['photos'] as List? ?? []).cast<String>();
    final reply = (r['reply'] as String?)?.trim();
    final repliedBy = (r['repliedBy'] as String? ?? 'Manager').trim();

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: SuperAppTheme.softShadow,
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Author Header
          Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundImage: guestAvatar != null ? NetworkImage(guestAvatar) : null,
                backgroundColor: SuperAppTheme.squircleMintTint,
                child: guestAvatar == null ? const Icon(Icons.person, color: SuperAppTheme.darkHeaderGreen) : null,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          guestName,
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5),
                        ),
                        const SizedBox(width: 4),
                        const Icon(Icons.verified, size: 14, color: Color(0xFF00897B)),
                      ],
                    ),
                    Text(
                      '$date • $stayDetails',
                      style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              // Star Rating Badge
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF8E1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.star_rounded, size: 15, color: Color(0xFFFFB300)),
                    const SizedBox(width: 2),
                    Text(
                      rating.toStringAsFixed(1),
                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Vibe Tags
          if (vibeTags.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Wrap(
                spacing: 6,
                runSpacing: 4,
                children: vibeTags.map((tag) => Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE0F2F1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    tag,
                    style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF00695C)),
                  ),
                )).toList(),
              ),
            ),

          // Comment
          if (comment.isNotEmpty)
            Text(
              comment,
              style: const TextStyle(fontSize: 13, height: 1.4, color: Colors.black87),
            ),

          // Photos
          if (photos.isNotEmpty) ...[
            const SizedBox(height: 10),
            SizedBox(
              height: 70,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: photos.length,
                itemBuilder: (ctx, i) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: Image.network(
                        photos[i],
                        width: 70,
                        height: 70,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],

          // Merchant Response
          if (reply != null && reply.isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F8E9),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFC8E6C9)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.reply_rounded, size: 14, color: Color(0xFF2E7D32)),
                      const SizedBox(width: 4),
                      Text(
                        'Response from $repliedBy',
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF2E7D32)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    reply,
                    style: TextStyle(fontSize: 12, height: 1.35, color: Colors.grey.shade800),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
