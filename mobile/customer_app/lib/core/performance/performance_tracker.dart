import 'dart:developer' as developer;
import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';

/// Lightweight performance instrumentation harness for measuring
/// frame timings, screen transitions, and build latencies.
///
/// Designed to add zero runtime overhead in production builds while providing
/// precise, repeatable metric baselines in profile/dev modes.
final class PerformanceTracker {
  PerformanceTracker._();
  static final PerformanceTracker instance = PerformanceTracker._();

  bool _isListening = false;
  final List<FrameTiming> _recentTimings = [];
  final Map<String, Stopwatch> _screenWatches = {};
  final Map<String, int> _screenLoadTimesMs = {};
  final Map<String, int> _activeResources = {};
  final Map<String, int> _peakResources = {};

  /// Start recording Flutter engine frame timings.
  void startFrameTracking() {
    if (_isListening || kReleaseMode) return;
    _isListening = true;
    SchedulerBinding.instance.addTimingsCallback(_onFrameTimings);
  }

  /// Stop recording Flutter engine frame timings.
  void stopFrameTracking() {
    if (!_isListening) return;
    _isListening = false;
    SchedulerBinding.instance.removeTimingsCallback(_onFrameTimings);
  }

  void _onFrameTimings(List<FrameTiming> timings) {
    _recentTimings.addAll(timings);
    // Keep a rolling window of the last 300 frames (~5 seconds at 60Hz)
    if (_recentTimings.length > 300) {
      _recentTimings.removeRange(0, _recentTimings.length - 300);
    }
  }

  /// Begin a screen navigation / transition measurement.
  void startScreenTransition(String screenName) {
    developer.Timeline.startSync('ScreenLaunch:$screenName');
    final watch = Stopwatch()..start();
    _screenWatches[screenName] = watch;
  }

  /// Complete a screen navigation / transition measurement after first frame rendered.
  void endScreenTransition(String screenName) {
    developer.Timeline.finishSync();
    final watch = _screenWatches.remove(screenName);
    if (watch != null) {
      watch.stop();
      _screenLoadTimesMs[screenName] = watch.elapsedMilliseconds;
      if (kDebugMode || kProfileMode) {
        developer.log(
          'Screen Transition [$screenName]: ${watch.elapsedMilliseconds} ms',
          name: 'PerformanceTracker',
        );
      }
    }
  }

  /// Compute percentile frame build time (in milliseconds) from the captured window.
  double getPercentileBuildDuration(double percentile) {
    if (_recentTimings.isEmpty) return 0.0;
    final sorted = _recentTimings
        .map((t) => t.buildDuration.inMicroseconds / 1000.0)
        .toList()
      ..sort();
    final index = ((sorted.length - 1) * percentile).clamp(0, sorted.length - 1).toInt();
    return sorted[index];
  }

  /// Compute percentile raster time (in milliseconds) from the captured window.
  double getPercentileRasterDuration(double percentile) {
    if (_recentTimings.isEmpty) return 0.0;
    final sorted = _recentTimings
        .map((t) => t.rasterDuration.inMicroseconds / 1000.0)
        .toList()
      ..sort();
    final index = ((sorted.length - 1) * percentile).clamp(0, sorted.length - 1).toInt();
    return sorted[index];
  }

  /// Ratio of frames that exceeded standard 16.6ms threshold (jank rate).
  double getJankRate() {
    if (_recentTimings.isEmpty) return 0.0;
    final jankyCount = _recentTimings.where((t) => t.totalSpan.inMilliseconds > 16).length;
    return (jankyCount / _recentTimings.length) * 100.0;
  }

  Map<String, int> get recordedScreenLoadTimes => Map.unmodifiable(_screenLoadTimesMs);
  Map<String, int> get activeResources => Map.unmodifiable(_activeResources);
  Map<String, int> get peakResources => Map.unmodifiable(_peakResources);

  void resourceStarted(String name) {
    final active = (_activeResources[name] ?? 0) + 1;
    _activeResources[name] = active;
    if (active > (_peakResources[name] ?? 0)) _peakResources[name] = active;
  }

  void resourceStopped(String name) {
    final active = (_activeResources[name] ?? 0) - 1;
    _activeResources[name] = active < 0 ? 0 : active;
  }

  void clearMetrics() {
    _recentTimings.clear();
    _screenWatches.clear();
    _screenLoadTimesMs.clear();
    _activeResources.clear();
    _peakResources.clear();
  }
}
