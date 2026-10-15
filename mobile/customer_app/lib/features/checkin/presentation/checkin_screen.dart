import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:scanloyal_customer/core/l10n/app_localizations.dart';
import 'package:scanloyal_customer/features/checkin/domain/checkin_models.dart';
import 'package:scanloyal_customer/features/checkin/presentation/checkin_controller.dart';

final class CheckInScreen extends ConsumerStatefulWidget {
  const CheckInScreen({this.initialPayload, super.key});
  final String? initialPayload;

  @override
  ConsumerState<CheckInScreen> createState() => _CheckInScreenState();
}

final class _CheckInScreenState extends ConsumerState<CheckInScreen> {
  final _scanner = MobileScannerController(autoStart: false);
  final _manualController = TextEditingController();
  bool _cameraReady = false;
  bool _permanentlyDenied = false;
  bool _handledDetection = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final payload = widget.initialPayload;
      if (payload != null && payload.isNotEmpty) {
        await _submit(payload);
      } else {
        await _requestCamera();
      }
    });
  }

  @override
  void dispose() {
    _scanner.dispose();
    _manualController.dispose();
    super.dispose();
  }

  Future<void> _requestCamera() async {
    final status = await Permission.camera.request();
    if (!mounted) return;
    setState(() {
      _cameraReady = status.isGranted;
      _permanentlyDenied = status.isPermanentlyDenied;
    });
    if (status.isGranted) await _scanner.start();
  }

  Future<void> _submit(String raw) async {
    if (_handledDetection) return;
    _handledDetection = true;
    await _scanner.stop();
    final success = await ref
        .read(checkInControllerProvider.notifier)
        .scanAndSubmit(raw);
    if (!success && mounted) _handledDetection = false;
  }

  Future<void> _pickQrImage() async {
    final image = await ImagePicker().pickImage(source: ImageSource.gallery);
    if (image == null) return;
    final capture = await _scanner.analyzeImage(image.path);
    final raw = capture?.barcodes.firstOrNull?.rawValue;
    if (raw == null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context).invalidQr)),
      );
      return;
    }
    await _submit(raw!);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(checkInControllerProvider);
    final result = state.value;
    if (result != null) {
      return _CheckInSuccess(result: result, onScanAgain: _scanAgain);
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context).scanToCheckIn),
        actions: [
          IconButton(
            tooltip: AppLocalizations.of(context).toggleTorch,
            onPressed: _cameraReady ? _scanner.toggleTorch : null,
            icon: const Icon(Icons.flashlight_on_outlined),
          ),
        ],
      ),
      body: Stack(
        children: [
          if (_cameraReady)
            MobileScanner(
              controller: _scanner,
              onDetect: (capture) {
                final raw = capture.barcodes.firstOrNull?.rawValue;
                if (raw != null) _submit(raw);
              },
            )
          else
            _CameraPermissionState(
              permanentlyDenied: _permanentlyDenied,
              onRetry: _requestCamera,
            ),
          if (_cameraReady) const _ScannerOverlay(),
          if (state.isLoading)
            const ColoredBox(
              color: Color(0x99000000),
              child: Center(child: CircularProgressIndicator()),
            ),
          if (state.hasError)
            Align(
              alignment: Alignment.bottomCenter,
              child: _ErrorSheet(error: state.error!, onRetry: _scanAgain),
            ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: state.isLoading ? null : _pickQrImage,
                  icon: const Icon(Icons.photo_library_outlined),
                  label: Text(AppLocalizations.of(context).chooseFromGallery),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: state.isLoading ? null : _showManualEntry,
                  icon: const Icon(Icons.keyboard_outlined),
                  label: Text(AppLocalizations.of(context).enterCode),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _scanAgain() async {
    ref.read(checkInControllerProvider.notifier).reset();
    _handledDetection = false;
    if (_cameraReady) await _scanner.start();
  }

  Future<void> _showManualEntry() async {
    final value = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (context) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          20,
          20,
          MediaQuery.viewInsetsOf(context).bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              AppLocalizations.of(context).enterCheckInCode,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _manualController,
              minLines: 2,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context).codeOrLink,
              ),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () =>
                  Navigator.pop(context, _manualController.text.trim()),
              child: Text(AppLocalizations.of(context).continueLabel),
            ),
          ],
        ),
      ),
    );
    if (value != null && value.isNotEmpty) await _submit(value);
  }
}

final class _ScannerOverlay extends StatelessWidget {
  const _ScannerOverlay();
  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: Center(
      child: Semantics(
        label: AppLocalizations.of(context).alignQr,
        child: Container(
          width: 270,
          height: 270,
          decoration: BoxDecoration(
            border: Border.all(
              color: Theme.of(context).colorScheme.primary,
              width: 4,
            ),
            borderRadius: BorderRadius.circular(28),
          ),
        ),
      ),
    ),
  );
}

final class _CameraPermissionState extends StatelessWidget {
  const _CameraPermissionState({
    required this.permanentlyDenied,
    required this.onRetry,
  });
  final bool permanentlyDenied;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.no_photography_outlined, size: 56),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context).cameraPermissionMessage,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: permanentlyDenied ? openAppSettings : onRetry,
            child: Text(
              permanentlyDenied
                  ? AppLocalizations.of(context).openSettings
                  : AppLocalizations.of(context).allowCamera,
            ),
          ),
        ],
      ),
    ),
  );
}

final class _ErrorSheet extends StatelessWidget {
  const _ErrorSheet({required this.error, required this.onRetry});
  final Object error;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) {
    final strings = AppLocalizations.of(context);
    final key = error is CheckInException
        ? (error as CheckInException).message
        : 'checkInFailed';
    final message = switch (key) {
      'invalidQr' => strings.invalidQr,
      'dailyLimitReached' => strings.dailyLimitReached,
      'outsideCheckInArea' => strings.outsideCheckInArea,
      'locationPermissionDenied' => strings.locationPermissionDenied,
      'locationServicesDisabled' => strings.locationServicesDisabled,
      _ => strings.checkInFailed,
    };
    return Material(
      color: Theme.of(context).colorScheme.surface,
      borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.error_outline,
              color: Theme.of(context).colorScheme.error,
              size: 42,
            ),
            const SizedBox(height: 12),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            FilledButton(onPressed: onRetry, child: Text(strings.scanAgain)),
          ],
        ),
      ),
    );
  }
}

final class _CheckInSuccess extends StatelessWidget {
  const _CheckInSuccess({required this.result, required this.onScanAgain});
  final CheckInResult result;
  final VoidCallback onScanAgain;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(),
    body: SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Spacer(),
            Icon(
              Icons.check_circle_rounded,
              size: 88,
              color: Theme.of(context).colorScheme.primary,
            ),
            const SizedBox(height: 24),
            Text(
              AppLocalizations.of(context).checkInSuccessful,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 8),
            Text(
              '${result.businessName} · ${result.branchName}',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 28),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    if (result.pointsEarned > 0)
                      _EarnedValue(
                        value: '+${result.pointsEarned}',
                        label: AppLocalizations.of(context).points,
                      ),
                    if (result.stampsEarned > 0)
                      _EarnedValue(
                        value: '+${result.stampsEarned}',
                        label: AppLocalizations.of(context).stamps,
                      ),
                  ],
                ),
              ),
            ),
            const Spacer(),
            FilledButton(
              onPressed: onScanAgain,
              child: Text(AppLocalizations.of(context).scanAgain),
            ),
          ],
        ),
      ),
    ),
  );
}

final class _EarnedValue extends StatelessWidget {
  const _EarnedValue({required this.value, required this.label});
  final String value;
  final String label;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      Text(value, style: Theme.of(context).textTheme.headlineMedium),
      Text(label),
    ],
  );
}
