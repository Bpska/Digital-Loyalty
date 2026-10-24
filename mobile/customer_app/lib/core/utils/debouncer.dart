import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

/// A lightweight timer-based debouncer for text input, rapid clicks, or filter toggles.
class Debouncer {
  Debouncer({this.duration = const Duration(milliseconds: 300)});

  final Duration duration;
  Timer? _timer;

  /// Runs [action] after [duration] has elapsed without another call to [run].
  void run(VoidCallback action) {
    _timer?.cancel();
    _timer = Timer(duration, action);
  }

  /// Cancels any active pending timer.
  void cancel() {
    _timer?.cancel();
    _timer = null;
  }

  /// Whether a timer is currently pending.
  bool get isPending => _timer?.isActive ?? false;

  void dispose() {
    cancel();
  }
}

/// Coordinates search queries by debouncing input, cancelling in-flight Dio requests,
/// and ignoring obsolete responses arriving out of order.
class SearchQueryCoordinator<T> {
  SearchQueryCoordinator({
    this.debounceDuration = const Duration(milliseconds: 300),
  });

  final Duration debounceDuration;
  Timer? _debounceTimer;
  CancelToken? _currentCancelToken;
  int _sequenceId = 0;
  bool _isDisposed = false;

  /// Submits a query. Debounces execution, cancels any previous in-flight request,
  /// executes [searchAction] with a [CancelToken], and invokes [onResult] ONLY IF
  /// the request is still the most recent query.
  void submitQuery({
    required String query,
    required Future<T> Function(String query, CancelToken cancelToken) searchAction,
    required void Function(T result) onResult,
    void Function(Object error)? onError,
    void Function()? onLoading,
  }) {
    if (_isDisposed) return;

    _debounceTimer?.cancel();
    _debounceTimer = Timer(debounceDuration, () async {
      if (_isDisposed) return;

      // Cancel previous in-flight network call
      if (_currentCancelToken != null && !_currentCancelToken!.isCancelled) {
        _currentCancelToken!.cancel('Obsolete search query cancelled.');
      }

      final cancelToken = CancelToken();
      _currentCancelToken = cancelToken;
      final currentSequence = ++_sequenceId;

      onLoading?.call();

      try {
        final result = await searchAction(query, cancelToken);

        // Check if query is still the latest and coordinator hasn't been disposed
        if (!_isDisposed && currentSequence == _sequenceId) {
          onResult(result);
        } else {
          if (kDebugMode) {
            debugPrint('[SearchQueryCoordinator] Ignored obsolete search response for seq #$currentSequence (latest #$_sequenceId)');
          }
        }
      } catch (e) {
        if (e is DioException && CancelToken.isCancel(e)) {
          // Request was cancelled cleanly — ignore
          return;
        }
        if (!_isDisposed && currentSequence == _sequenceId) {
          onError?.call(e);
        }
      } finally {
        if (currentSequence == _sequenceId) {
          _currentCancelToken = null;
        }
      }
    });
  }

  /// Cancels in-flight requests and any pending debounce timer immediately.
  void cancel() {
    _debounceTimer?.cancel();
    _debounceTimer = null;
    if (_currentCancelToken != null && !_currentCancelToken!.isCancelled) {
      _currentCancelToken!.cancel('Search explicitly cancelled.');
      _currentCancelToken = null;
    }
  }

  void dispose() {
    _isDisposed = true;
    cancel();
  }
}
