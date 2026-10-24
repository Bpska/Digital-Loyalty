import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

/// Immutable state container for a paginated list.
@immutable
class PaginatedState<T> {
  const PaginatedState({
    this.items = const [],
    this.nextCursor,
    this.hasNextPage = true,
    this.isLoadingFirstPage = false,
    this.isLoadingNextPage = false,
    this.isRefreshing = false,
    this.firstPageError,
    this.nextPageError,
  });

  /// The current deduplicated and stably ordered items.
  final List<T> items;

  /// Opaque cursor or page token for fetching subsequent pages.
  final String? nextCursor;

  /// Whether more items are available on the server.
  final bool hasNextPage;

  /// True during the initial page load when no items exist yet.
  final bool isLoadingFirstPage;

  /// True when a subsequent page is being fetched.
  final bool isLoadingNextPage;

  /// True when the list is refreshing in the background while preserving current items.
  final bool isRefreshing;

  /// Error encountered during initial load.
  final Object? firstPageError;

  /// Error encountered when loading the next page (existing items are preserved).
  final Object? nextPageError;

  bool get isEmpty => items.isEmpty;
  bool get isNotEmpty => items.isNotEmpty;
  bool get hasError => firstPageError != null || nextPageError != null;

  PaginatedState<T> copyWith({
    List<T>? items,
    String? nextCursor,
    bool? hasNextPage,
    bool? isLoadingFirstPage,
    bool? isLoadingNextPage,
    bool? isRefreshing,
    Object? firstPageError,
    bool clearFirstPageError = false,
    Object? nextPageError,
    bool clearNextPageError = false,
  }) {
    return PaginatedState<T>(
      items: items ?? this.items,
      nextCursor: nextCursor ?? this.nextCursor,
      hasNextPage: hasNextPage ?? this.hasNextPage,
      isLoadingFirstPage: isLoadingFirstPage ?? this.isLoadingFirstPage,
      isLoadingNextPage: isLoadingNextPage ?? this.isLoadingNextPage,
      isRefreshing: isRefreshing ?? this.isRefreshing,
      firstPageError: clearFirstPageError ? null : (firstPageError ?? this.firstPageError),
      nextPageError: clearNextPageError ? null : (nextPageError ?? this.nextPageError),
    );
  }
}

/// A page result returned by a page fetcher function.
class PageResult<T> {
  const PageResult({
    required this.items,
    this.nextCursor,
    this.hasNextPage = true,
  });

  final List<T> items;
  final String? nextCursor;
  final bool hasNextPage;
}

/// High-performance manager for paginated lists providing:
/// - Duplicate prevention via ID selector
/// - Stable ordering preservation
/// - Concurrency limits (only 1 page fetch in flight)
/// - Error preservation (existing list preserved if page fetch fails)
/// - Seamless background refresh without clearing the screen
class PaginatedListManager<T> {
  PaginatedListManager({
    required this.fetchPage,
    required this.idSelector,
    this.comparator,
    List<T> initialItems = const [],
    this.onStateChanged,
  }) {
    _state = PaginatedState<T>(
      items: _deduplicateAndSort(initialItems),
      hasNextPage: true,
    );
  }

  /// Function that fetches a page given an optional cursor.
  final Future<PageResult<T>> Function(String? cursor) fetchPage;

  /// Extracts a unique string identifier from an item for duplicate prevention.
  final String Function(T item) idSelector;

  /// Optional stable sorting comparator.
  final int Function(T a, T b)? comparator;

  /// Listener invoked whenever the state updates.
  final void Function(PaginatedState<T> state)? onStateChanged;

  PaginatedState<T> _state = const PaginatedState();
  PaginatedState<T> get state => _state;

  bool _isFetching = false;

  void _setState(PaginatedState<T> newState) {
    _state = newState;
    onStateChanged?.call(_state);
  }

  /// Loads the first page. If [forceRefresh] is true or items already exist,
  /// preserves existing list content during fetch (no screen blanking).
  Future<void> loadInitial({bool forceRefresh = false}) async {
    if (_isFetching) return;
    _isFetching = true;

    final hasExistingItems = _state.items.isNotEmpty;
    _setState(
      _state.copyWith(
        isLoadingFirstPage: !hasExistingItems,
        isRefreshing: hasExistingItems,
        clearFirstPageError: true,
        clearNextPageError: true,
      ),
    );

    try {
      final result = await fetchPage(null);
      final newItems = _deduplicateAndSort(result.items);

      _setState(
        _state.copyWith(
          items: newItems,
          nextCursor: result.nextCursor,
          hasNextPage: result.hasNextPage && (result.nextCursor != null || result.items.isNotEmpty),
          isLoadingFirstPage: false,
          isRefreshing: false,
          clearFirstPageError: true,
          clearNextPageError: true,
        ),
      );
    } catch (e) {
      _setState(
        _state.copyWith(
          isLoadingFirstPage: false,
          isRefreshing: false,
          firstPageError: e,
        ),
      );
    } finally {
      _isFetching = false;
    }
  }

  /// Fetches the next page of items.
  ///
  /// Guarantees:
  /// - Strict concurrency limit (ignored if another fetch is in flight)
  /// - Preserves all existing items if the network/fetch fails
  /// - Deduplicates newly received items against existing items
  Future<void> fetchNextPage() async {
    // 1. Guard against duplicate concurrency or when no more pages exist
    if (_isFetching || !_state.hasNextPage || _state.isLoadingNextPage) {
      return;
    }
    _isFetching = true;

    _setState(
      _state.copyWith(
        isLoadingNextPage: true,
        clearNextPageError: true,
      ),
    );

    try {
      final result = await fetchPage(_state.nextCursor);

      // 2. Prevent duplicate entries using idSelector
      final seenIds = _state.items.map(idSelector).toSet();
      final freshItems = result.items.where((item) => seenIds.add(idSelector(item))).toList();

      final combined = [..._state.items, ...freshItems];
      if (comparator != null) {
        combined.sort(comparator!);
      }

      final hasMore = result.hasNextPage && (result.nextCursor != null || result.items.isNotEmpty);

      _setState(
        _state.copyWith(
          items: combined,
          nextCursor: result.nextCursor,
          hasNextPage: hasMore,
          isLoadingNextPage: false,
          clearNextPageError: true,
        ),
      );
    } catch (e) {
      // 3. CRITICAL: Preserve existing list content on failure!
      if (kDebugMode) {
        debugPrint('[PaginatedListManager] Failed loading next page: $e. Preserving ${_state.items.length} items.');
      }
      _setState(
        _state.copyWith(
          isLoadingNextPage: false,
          nextPageError: e,
        ),
      );
    } finally {
      _isFetching = false;
    }
  }

  /// Helper to deduplicate and sort items.
  List<T> _deduplicateAndSort(List<T> rawItems) {
    final seen = <String>{};
    final unique = <T>[];
    for (final item in rawItems) {
      final id = idSelector(item);
      if (seen.add(id)) {
        unique.add(item);
      }
    }
    if (comparator != null) {
      unique.sort(comparator!);
    }
    return unique;
  }
}

/// Scroll listener that triggers [onPrefetch] shortly before reaching the bottom
/// (e.g. within [prefetchDistance] pixels of the max scroll extent).
class PaginatedScrollListener {
  PaginatedScrollListener({
    required this.scrollController,
    required this.onPrefetch,
    this.prefetchDistance = 400.0,
  }) {
    scrollController.addListener(_onScroll);
  }

  final ScrollController scrollController;
  final VoidCallback onPrefetch;
  final double prefetchDistance;

  void _onScroll() {
    if (!scrollController.hasClients) return;
    final position = scrollController.position;
    if (position.maxScrollExtent - position.pixels <= prefetchDistance) {
      onPrefetch();
    }
  }

  void dispose() {
    scrollController.removeListener(_onScroll);
  }
}
