import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/features/nearby/presentation/circle_picks_provider.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';

class FindFriendsScreen extends ConsumerStatefulWidget {
  final bool showBackButton;

  const FindFriendsScreen({super.key, this.showBackButton = true});

  @override
  ConsumerState<FindFriendsScreen> createState() => _FindFriendsScreenState();
}

class _FindFriendsScreenState extends ConsumerState<FindFriendsScreen> {
  bool _isLoading = true;
  bool _isError = false;
  List<Map<String, dynamic>> _friends = [];
  final Set<String> _followedIds = {};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadFriends());
  }

  Future<void> _loadFriends() async {
    setState(() { _isLoading = true; _isError = false; });

    final uid = ref.read(currentUserIdProvider);
    if (uid == null) {
      setState(() { _isLoading = false; });
      return;
    }

    try {
      final api = ref.read(diningApiProvider);
      await ref.read(syncLegacyCircleProvider(uid).future);
      if (!mounted) return;
      final userDoc = await FirebaseFirestore.instance.collection('users').doc(uid).get();
      final contactPhones = List<String>.from(userDoc.data()?['contactPhones'] ?? []);

      if (contactPhones.isEmpty) {
        if (mounted) setState(() { _isLoading = false; });
        return;
      }

      final results = <Map<String, dynamic>>[];

      // Batch in groups of 30 (Firestore whereIn limit)
      for (var i = 0; i < contactPhones.length; i += 30) {
        final batch = contactPhones.sublist(i, (i + 30).clamp(0, contactPhones.length));
        final snap = await FirebaseFirestore.instance
            .collection('users')
            .where('phone', whereIn: batch)
            .get();
        for (final doc in snap.docs) {
          if (doc.id != uid) {
            results.add({...doc.data(), 'uid': doc.id});
          }
        }
      }

      final follows = await api.dio.get<Map<String, dynamic>>('/customer/circle/following');
      final alreadyFollowing = (follows.data?['userIds'] as List).cast<String>();

      if (mounted) {
        setState(() {
          _friends = results;
          _followedIds
            ..clear()
            ..addAll(alreadyFollowing);
          _isLoading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() { _isLoading = false; _isError = true; });
    }
  }

  Future<void> _follow(String friendId) async {
    final uid = ref.read(currentUserIdProvider);
    if (uid == null) return;

    setState(() => _followedIds.add(friendId));

    try {
      final response = await ref.read(diningApiProvider).dio.post<Map<String, dynamic>>(
        '/customer/circle/following',
        data: {'userIds': [friendId]},
      );
      if (!(response.data?['userIds'] as List).contains(friendId)) {
        throw StateError('This account is no longer available');
      }
      if (mounted) ref.invalidate(circlePicksProvider);
    } catch (_) {
      if (!mounted) return;
      setState(() => _followedIds.remove(friendId));
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.tr('Could not follow this person. Please try again.'))),
      );
    }
  }

  void _invite() {
    SharePlus.instance.share(
      ShareParams(text: 'Join me on HeyLane — discover the best places in Bhubaneswar! Download now: https://heylane.in'),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        leading: widget.showBackButton
            ? IconButton(
                icon: HeyLaneIcon(HeyLaneIconName.uiBack, size: 22, color: context.heyLane.text),
                onPressed: () => Navigator.of(context).maybePop(),
              )
            : null,
        title: Text(context.tr('Find Friends'), style: HeyLaneType.title2(color: context.heyLane.text)),
        actions: [
          if (!widget.showBackButton)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: HeyLaneColors.emerald,
                  foregroundColor: HeyLaneColors.white,
                  minimumSize: const Size(96, 48),
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  visualDensity: VisualDensity.standard,
                  tapTargetSize: MaterialTapTargetSize.padded,
                ),
                onPressed: () => Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (_) => const HeyLaneAppShell()),
                  (route) => false,
                ),
                child: Text(
                  context.tr('Done'),
                  style: HeyLaneType.label(color: HeyLaneColors.white)
                      .copyWith(fontSize: 16),
                ),
              ),
            ),
        ],
      ),
      body: _isLoading
          ? _buildSkeletons()
          : _isError
              ? _buildError()
              : _friends.isEmpty
                  ? _buildEmpty()
                  : _buildList(),
    );
  }

  Widget _buildList() {
    return ListView(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      children: [
        Text(
          context.tr("{0} friend{1} on HeyLane", {'0': _friends.length, '1': _friends.length == 1 ? '' : 's'}),
          style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontSize: 15),
        ),
        const SizedBox(height: 16),
        ..._friends.map(_buildFriendTile),
        const SizedBox(height: 24),
        OutlinedButton(
          onPressed: _invite,
          style: OutlinedButton.styleFrom(
            foregroundColor: HeyLaneColors.emerald,
            side: const BorderSide(color: HeyLaneColors.emerald),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            minimumSize: const Size(double.infinity, 48),
          ),
          child:  Text(context.tr('Invite More Friends'), style: TextStyle(fontFamily: 'Geist', fontSize: 15, fontWeight: FontWeight.w600)),
        ),
      ],
    );
  }

  Widget _buildFriendTile(Map<String, dynamic> friend) {
    final name = friend['name'] as String? ?? context.tr('Unknown');
    final vibes = friend['vibesCount'] as int? ?? 0;
    final friendId = friend['uid'] as String;
    final isFollowed = _followedIds.contains(friendId);

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: context.heyLane.border))),
      child: Row(
        children: [
          CircleAvatar(
            radius: 22,
            backgroundColor: const Color(0xFFE0DED8),
            child: Text(
              name.isNotEmpty ? name[0].toUpperCase() : '?',
              style: TextStyle(fontFamily: 'Geist', fontSize: 18, fontWeight: FontWeight.w600, color: context.heyLane.text),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: TextStyle(fontFamily: 'Geist', fontSize: 15, fontWeight: FontWeight.w600, color: context.heyLane.text)),
                Text(context.tr("{0} Vibes", {'0': vibes}), style: TextStyle(fontFamily: 'Geist', fontSize: 13, color: context.heyLane.text.withValues(alpha: 0.5))),
              ],
            ),
          ),
          SizedBox(
            height: 36,
            child: isFollowed
                ? OutlinedButton(
                    onPressed: null,
                    style: OutlinedButton.styleFrom(
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    child:  Text(context.tr('Following'), style: TextStyle(fontFamily: 'Geist', fontSize: 13)),
                  )
                : ElevatedButton(
                    onPressed: () => _follow(friendId),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: HeyLaneColors.emerald,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      elevation: 0,
                    ),
                    child:  Text(context.tr('Follow'), style: TextStyle(fontFamily: 'Geist', fontSize: 13, fontWeight: FontWeight.w600)),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(40),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 80, height: 80,
              decoration: BoxDecoration(
                color: HeyLaneColors.gold.withValues(alpha: 0.15),
                shape: BoxShape.circle,
              ),
              child: const Center(child: HeyLaneIcon(HeyLaneIconName.uiStar, size: 36, color: HeyLaneColors.gold)),
            ),
            const SizedBox(height: 20),
            Text(context.tr('No friends on HeyLane yet'), style: HeyLaneType.title3(color: context.heyLane.text)),
            const SizedBox(height: 8),
            Text(
              context.tr('Invite your friends to discover the best places in Bhubaneswar together.'),
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),
            const SizedBox(height: 24),
            OutlinedButton(
              onPressed: _invite,
              style: OutlinedButton.styleFrom(
                foregroundColor: HeyLaneColors.emerald,
                side: const BorderSide(color: HeyLaneColors.emerald),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                minimumSize: const Size(200, 48),
              ),
              child:  Text(context.tr('Invite Friends'), style: TextStyle(fontFamily: 'Geist', fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildError() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 36, color: HeyLaneColors.sos),
          const SizedBox(height: 12),
          Text(context.tr('Could not load friends'), style: HeyLaneType.title3(color: context.heyLane.text)),
          const SizedBox(height: 16),
          OutlinedButton(onPressed: _loadFriends, child:  Text(context.tr('Retry'))),
        ],
      ),
    );
  }

  Widget _buildSkeletons() {
    return Padding(
      padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
      child: Column(
        children: List.generate(6, (_) => Container(
          margin: const EdgeInsets.only(bottom: 12), height: 56,
          decoration: BoxDecoration(color: context.heyLane.surface, borderRadius: BorderRadius.circular(14)),
        )),
      ),
    );
  }
}
