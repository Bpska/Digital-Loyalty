import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';

Future<Map<String, String>?> scanDiningTable(
  BuildContext context,
  Dio dio, {
  String? businessId,
  String? branchId,
  String? initialTableCode,
}) {
  return TableQrScannerDialog.show(
    context,
    initialTableCode: initialTableCode,
    resolveTable: (code) async {
      final scannedBusiness = code['businessId'];
      final scannedBranch = code['branchId'];
      if (businessId != null &&
          scannedBusiness != null &&
          scannedBusiness.toLowerCase() != businessId.toLowerCase()) {
        throw const FormatException(
          'This table QR belongs to a different café.',
        );
      }
      if (branchId != null &&
          scannedBranch != null &&
          scannedBranch.toLowerCase() != branchId.toLowerCase()) {
        throw const FormatException(
          'This table QR belongs to a different café branch.',
        );
      }
      final targetBusiness = businessId ?? scannedBusiness;
      final targetBranch = branchId ?? scannedBranch;
      final tableId = code['tableId'];
      if (targetBusiness == null ||
          (businessId == null && (targetBranch == null || tableId == null))) {
        throw const FormatException('Scan a table QR from a café to continue.');
      }

      final response = await dio.get<Map<String, dynamic>>(
        '/customer/dining/resolve',
        queryParameters: {
          'businessId': targetBusiness,
          if (targetBranch != null) 'branchId': targetBranch,
          if (tableId != null)
            'tableId': tableId
          else
            'table': code['tableCode'],
        },
      );
      final data = response.data;
      final verifiedId = data?['tableId']?.toString() ?? '';
      final verifiedNumber = data?['tableNumber']?.toString() ?? '';
      final verifiedBusiness = data?['businessId']?.toString() ?? '';
      final verifiedBranch = data?['branchId']?.toString() ?? '';
      if (verifiedId.isEmpty ||
          verifiedNumber.isEmpty ||
          verifiedBusiness.toLowerCase() != targetBusiness.toLowerCase() ||
          verifiedBranch.isEmpty ||
          (targetBranch != null &&
              verifiedBranch.toLowerCase() != targetBranch.toLowerCase()) ||
          (tableId != null &&
              verifiedId.toLowerCase() != tableId.toLowerCase())) {
        throw const FormatException(
          'This QR does not match an active table for this café.',
        );
      }
      return {
        'tableId': verifiedId,
        'tableCode': verifiedNumber,
        'businessId': verifiedBusiness,
        'branchId': verifiedBranch,
        'businessName': data?['businessName']?.toString() ?? 'Café',
      };
    },
  );
}

/// TableQrScannerDialog: Live camera QR code scanner with manual fallback for dining tables.
class TableQrScannerDialog extends StatefulWidget {
  final String? initialTableCode;
  final void Function(String tableCode, String? tableId)? onTableSelected;
  final Future<Map<String, String>> Function(Map<String, String> code)?
  resolveTable;

  const TableQrScannerDialog({
    super.key,
    this.initialTableCode,
    this.onTableSelected,
    this.resolveTable,
  });

  static Future<Map<String, String>?> show(
    BuildContext context, {
    String? initialTableCode,
    void Function(String tableCode, String? tableId)? onTableSelected,
    Future<Map<String, String>> Function(Map<String, String> code)?
    resolveTable,
  }) {
    return Navigator.of(context, rootNavigator: true).push<Map<String, String>>(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => TableQrScannerDialog(
          initialTableCode: initialTableCode,
          onTableSelected: onTableSelected,
          resolveTable: resolveTable,
        ),
      ),
    );
  }

  @override
  State<TableQrScannerDialog> createState() => _TableQrScannerDialogState();
}

class _TableQrScannerDialogState extends State<TableQrScannerDialog>
    with TickerProviderStateMixin, WidgetsBindingObserver {
  late final MobileScannerController _cameraController;
  late final TextEditingController _manualController;
  late final AnimationController _laserAnim;
  late final AnimationController _borderAnim;
  bool _picking = false;
  bool _manualOpen = false;
  bool _showZoom = false;
  double _zoom = 0;
  bool _isProcessing = false;
  String? _errorMessage;
  String? _rejectedCode;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _manualController = TextEditingController(
      text: widget.initialTableCode ?? '',
    );
    _cameraController = MobileScannerController(
      detectionSpeed: DetectionSpeed.normal,
      formats: const [BarcodeFormat.qrCode],
      facing: CameraFacing.back,
      torchEnabled: false,
    );
    _laserAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);
    _borderAnim = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 5),
    )..repeat();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _borderAnim.stop();
      _laserAnim.stop();
    } else {
      if (!_borderAnim.isAnimating) _borderAnim.repeat();
      if (!_laserAnim.isAnimating) _laserAnim.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _cameraController.dispose();
    _manualController.dispose();
    _laserAnim.dispose();
    _borderAnim.dispose();
    super.dispose();
  }

  void _handleBarcode(BarcodeCapture capture) {
    if (_isProcessing || _picking || _manualOpen || !mounted) return;
    final barcode = capture.barcodes.firstOrNull?.rawValue?.trim();
    if (barcode == null || barcode.isEmpty || barcode == _rejectedCode) return;

    _processCode(barcode);
  }

  Future<void> _processCode(String rawCode) async {
    setState(() {
      _isProcessing = true;
      _errorMessage = null;
    });

    try {
      String tableCode = rawCode;
      String? tableId;
      String? businessId;
      String? branchId;

      // Check if code is a URL or custom scheme (e.g. heylane://dine-in/order?tableId=xyz&businessId=...&branchId=...)
      final uri = Uri.tryParse(rawCode);
      if (uri != null &&
          (uri.queryParameters.isNotEmpty ||
              uri.scheme == 'heylane' ||
              uri.scheme == 'http' ||
              uri.scheme == 'https')) {
        final q = uri.queryParameters;
        tableId = q['tableId'] ?? q['id'];
        businessId = q['businessId'];
        branchId = q['branchId'];
        final rawTable =
            q['table'] ?? q['tableNumber'] ?? q['tableCode'] ?? q['tableName'];
        if (rawTable != null && rawTable.isNotEmpty) {
          tableCode = RegExp(r'^\d+$').hasMatch(rawTable)
              ? 'Table $rawTable'
              : rawTable;
        } else if (tableId != null && tableId.isNotEmpty) {
          final shortId = tableId.length > 4
              ? tableId.substring(0, 4).toUpperCase()
              : tableId.toUpperCase();
          tableCode = 'Table $shortId';
        } else {
          throw const FormatException('Not a table QR');
        }
      } else if (rawCode.toLowerCase().contains('table')) {
        tableCode = rawCode;
      } else if (RegExp(r'^\d+$').hasMatch(rawCode)) {
        tableCode = 'Table $rawCode';
      }

      final code = {
        'tableCode': tableCode,
        if (tableId != null && tableId.isNotEmpty) 'tableId': tableId,
        if (businessId != null && businessId.isNotEmpty)
          'businessId': businessId,
        if (branchId != null && branchId.isNotEmpty) 'branchId': branchId,
      };
      final resolveTable = widget.resolveTable;
      final result = resolveTable == null ? code : await resolveTable(code);
      if (!mounted || ModalRoute.isCurrentOf(context) != true) return;
      HapticFeedback.mediumImpact();
      widget.onTableSelected?.call(result['tableCode']!, result['tableId']);
      Navigator.of(context).pop(result);
    } catch (error) {
      if (!mounted) return;
      final message = switch (error) {
        FormatException() => error.message,
        DioException() when [400, 404].contains(error.response?.statusCode) =>
          'This table QR is invalid or inactive for this café.',
        DioException() =>
          'Could not verify this table. Check your connection and try again.',
        _ => 'Could not read this table QR.',
      };
      setState(() {
        _rejectedCode = rawCode;
        _isProcessing = false;
        _errorMessage = message;
      });
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_picking || _manualOpen || _isProcessing) return;
    if (state == AppLifecycleState.resumed) {
      _cameraAction(() => _cameraController.start());
    } else {
      _cameraAction(() => _cameraController.stop());
    }
  }

  Future<void> _cameraAction(Future<void> Function() action) async {
    try {
      await action();
    } catch (_) {
      if (mounted) {
        setState(
          () => _errorMessage =
              'Camera unavailable. Try again, choose a photo, or enter your table number.',
        );
      }
    }
  }

  Future<void> _pickImage() async {
    if (_picking || _isProcessing) return;
    setState(() {
      _picking = true;
      _errorMessage = null;
    });
    try {
      await _cameraController.stop();
      final file = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (!mounted || file == null) return;
      final capture = await _cameraController.analyzeImage(
        file.path,
        formats: [BarcodeFormat.qrCode],
      );
      if (!mounted) return;
      final code = capture?.barcodes.firstOrNull?.rawValue?.trim();
      if (code == null || code.isEmpty) {
        setState(
          () => _errorMessage =
              'No QR code found. Choose a clear photo of your table QR.',
        );
      } else {
        await _processCode(code);
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => _errorMessage =
              'Could not scan this photo. Try the camera or enter your table number.',
        );
      }
    } finally {
      if (mounted) {
        setState(() => _picking = false);
        if (!_isProcessing) {
          await _cameraAction(() => _cameraController.start());
        }
      }
    }
  }

  Future<void> _enterTable() async {
    _manualOpen = true;
    await _cameraAction(() => _cameraController.stop());
    if (!mounted) return;
    final code = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Enter table number'),
        content: TextField(
          controller: _manualController,
          autofocus: true,
          textInputAction: TextInputAction.done,
          decoration: const InputDecoration(labelText: 'Table number or name'),
          onSubmitted: (value) {
            if (value.trim().isNotEmpty) {
              Navigator.pop(dialogContext, value.trim());
            }
          },
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              if (_manualController.text.trim().isNotEmpty) {
                Navigator.pop(dialogContext, _manualController.text.trim());
              }
            },
            child: const Text('Continue'),
          ),
        ],
      ),
    );
    _manualOpen = false;
    if (!mounted) return;
    if (code != null) {
      await _processCode(code);
    }
    if (!_isProcessing) await _cameraAction(() => _cameraController.start());
  }

  Widget _control(
    IconData icon,
    String label,
    VoidCallback? onTap, {
    bool active = false,
  }) => Expanded(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        IconButton.filledTonal(
          tooltip: label,
          onPressed: onTap,
          style: IconButton.styleFrom(
            backgroundColor: active
                ? HeyLaneColors.openGreen
                : HeyLaneColors.nightSoft.withValues(alpha: .85),
            foregroundColor: active
                ? HeyLaneColors.nightDeep
                : HeyLaneColors.textOnDark,
            disabledForegroundColor: HeyLaneColors.textMutedOnDark,
            minimumSize: const Size(52, 52),
          ),
          icon: Icon(icon),
        ),
        const SizedBox(height: 8),
        Text(
          label,
          style: const TextStyle(color: HeyLaneColors.textOnDark, fontSize: 12),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    const accent = HeyLaneColors.openGreen;
    return Scaffold(
      backgroundColor: HeyLaneColors.nightDeep,
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(32),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      MobileScanner(
                        controller: _cameraController,
                        onDetect: _handleBarcode,
                        errorBuilder: (context, error, child) => ColoredBox(
                          color: HeyLaneColors.nightSurface,
                          child: Center(
                            child: Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 28,
                              ),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.videocam_off_outlined,
                                    color: accent,
                                    size: 40,
                                  ),
                                  const SizedBox(height: 12),
                                  Text(
                                    error.errorCode ==
                                            MobileScannerErrorCode
                                                .permissionDenied
                                        ? 'Allow camera access to scan your table QR'
                                        : 'Camera is unavailable',
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: HeyLaneColors.textOnDark,
                                      fontSize: 17,
                                    ),
                                  ),
                                  const SizedBox(height: 12),
                                  FilledButton(
                                    onPressed: () async {
                                      if (error.errorCode ==
                                          MobileScannerErrorCode
                                              .permissionDenied) {
                                        await openAppSettings();
                                      } else {
                                        await _cameraAction(
                                          () => _cameraController.start(),
                                        );
                                      }
                                    },
                                    child: Text(
                                      error.errorCode ==
                                              MobileScannerErrorCode
                                                  .permissionDenied
                                          ? 'Open settings'
                                          : 'Retry camera',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                      const IgnorePointer(
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                              colors: [
                                HeyLaneColors.nightDeep,
                                Colors.transparent,
                                Colors.transparent,
                                HeyLaneColors.nightDeep,
                              ],
                              stops: [0, .28, .55, 1],
                            ),
                          ),
                        ),
                      ),
                      ValueListenableBuilder<MobileScannerState>(
                        valueListenable: _cameraController,
                        builder: (context, camera, _) => Stack(
                          children: [
                            if (camera.isRunning && !_picking)
                              Center(
                                child: FractionallySizedBox(
                                  widthFactor: .66,
                                  child: AspectRatio(
                                    aspectRatio: 1,
                                    child: AnimatedBuilder(
                                      animation: _laserAnim,
                                      builder: (context, _) => CustomPaint(
                                        painter: _ScanFramePainter(
                                          MediaQuery.disableAnimationsOf(
                                                context,
                                              )
                                              ? .5
                                              : _laserAnim.value,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            Positioned(
                              left: 20,
                              right: 20,
                              bottom: 20,
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (_errorMessage != null)
                                    Padding(
                                      padding: const EdgeInsets.only(
                                        bottom: 12,
                                      ),
                                      child: Text(
                                        _errorMessage!,
                                        textAlign: TextAlign.center,
                                        style: const TextStyle(
                                          color: HeyLaneColors.goldTint,
                                        ),
                                      ),
                                    ),
                                  if (_rejectedCode != null)
                                    TextButton(
                                      onPressed: () => setState(() {
                                        _rejectedCode = null;
                                        _errorMessage = null;
                                      }),
                                      child: const Text(
                                        'Scan again',
                                        style: TextStyle(color: Colors.white),
                                      ),
                                    ),
                                  if (_showZoom && camera.isRunning)
                                    Row(
                                      children: [
                                        const Icon(
                                          Icons.zoom_out,
                                          color: HeyLaneColors.textOnDark,
                                        ),
                                        Expanded(
                                          child: Slider(
                                            value: _zoom,
                                            activeColor: accent,
                                            semanticFormatterCallback: (v) =>
                                                '${(v * 100).round()} percent zoom',
                                            onChanged: (value) {
                                              setState(() => _zoom = value);
                                              _cameraAction(
                                                () => _cameraController
                                                    .setZoomScale(value),
                                              );
                                            },
                                          ),
                                        ),
                                        const Icon(
                                          Icons.zoom_in,
                                          color: HeyLaneColors.textOnDark,
                                        ),
                                      ],
                                    ),
                                  const Text(
                                    'Align the table QR inside the frame',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      color: HeyLaneColors.textSoftOnDark,
                                      fontSize: 13,
                                    ),
                                  ),
                                  const SizedBox(height: 22),
                                  Row(
                                    children: [
                                      _control(
                                        Icons.photo_library_outlined,
                                        'Gallery',
                                        _picking || _isProcessing
                                            ? null
                                            : _pickImage,
                                      ),
                                      _control(
                                        camera.torchState == TorchState.on
                                            ? Icons.flash_on_rounded
                                            : Icons.flash_off_rounded,
                                        'Torch',
                                        camera.isRunning &&
                                                camera.torchState !=
                                                    TorchState.unavailable
                                            ? () => _cameraAction(
                                                () => _cameraController
                                                    .toggleTorch(),
                                              )
                                            : null,
                                        active:
                                            camera.torchState == TorchState.on,
                                      ),
                                      _control(
                                        Icons.zoom_in_rounded,
                                        'Zoom',
                                        camera.isRunning
                                            ? () => setState(
                                                () => _showZoom = !_showZoom,
                                              )
                                            : null,
                                        active: _showZoom,
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      Positioned(
                        top: 12,
                        left: 12,
                        right: 20,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            IconButton.filledTonal(
                              tooltip: 'Back',
                              onPressed: () => Navigator.pop(context),
                              style: IconButton.styleFrom(
                                backgroundColor: HeyLaneColors.nightSurface,
                                foregroundColor: HeyLaneColors.textOnDark,
                              ),
                              icon: const Icon(Icons.arrow_back_rounded),
                            ),
                            const Padding(
                              padding: EdgeInsets.fromLTRB(10, 16, 0, 0),
                              child: Text(
                                'Scan your table QR',
                                style: TextStyle(
                                  color: HeyLaneColors.textOnDark,
                                  fontSize: 28,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            const Padding(
                              padding: EdgeInsets.fromLTRB(10, 8, 0, 0),
                              child: Text(
                                'Your table. Your menu. Ready to order.',
                                style: TextStyle(
                                  color: HeyLaneColors.textSoftOnDark,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      Positioned.fill(
                        child: IgnorePointer(
                          child: RepaintBoundary(
                            child: CustomPaint(
                              painter: _CameraBorderPainter(_borderAnim),
                            ),
                          ),
                        ),
                      ),
                      if (_picking || _isProcessing)
                        const Center(
                          child: CircularProgressIndicator(color: accent),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
              child: SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: _picking || _isProcessing ? null : _enterTable,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: HeyLaneColors.textOnDark,
                    backgroundColor: HeyLaneColors.nightSoft,
                    side: const BorderSide(color: HeyLaneColors.hairlineOnDark),
                    padding: const EdgeInsets.symmetric(vertical: 18),
                  ),
                  icon: const Icon(Icons.table_restaurant_outlined, size: 20),
                  label: const Text('Enter table number manually'),
                ),
              ),
            ),
            const Padding(
              padding: EdgeInsets.only(bottom: 14),
              child: Text(
                'HEYLANE  /  DINE IN',
                style: TextStyle(
                  color: HeyLaneColors.textMutedOnDark,
                  fontSize: 10,
                  letterSpacing: 2,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A continuous clockwise highlight following the camera's rounded perimeter.
/// Only this paint layer redraws on each animation tick.
class _CameraBorderPainter extends CustomPainter {
  _CameraBorderPainter(this.animation) : super(repaint: animation);
  final Animation<double> animation;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.width < 8 || size.height < 8) return;
    final outline = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          (Offset.zero & size).deflate(3),
          const Radius.circular(29),
        ),
      );
    canvas.drawPath(
      outline,
      Paint()
        ..color = HeyLaneColors.hairlineOnDark
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
    final metric = outline.computeMetrics().first;
    final length = metric.length;
    const segments = 40;
    final trail = length * .24;
    final head = animation.value * length;
    for (var i = 0; i < segments; i++) {
      final strength = (i + 1) / segments;
      final start = (head - trail + trail * i / segments) % length;
      final end = start + trail / segments + .5;
      final section = metric.extractPath(start, end.clamp(0, length));
      if (end > length) {
        section.addPath(metric.extractPath(0, end - length), Offset.zero);
      }
      canvas.drawPath(
        section,
        Paint()
          ..color = HeyLaneColors.openGreen.withValues(alpha: strength * .5)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 8
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5),
      );
      canvas.drawPath(
        section,
        Paint()
          ..color = Color.lerp(
            HeyLaneColors.emerald,
            HeyLaneColors.emeraldTint,
            strength,
          )!.withValues(alpha: strength)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(_CameraBorderPainter oldDelegate) =>
      oldDelegate.animation != animation;
}

class _ScanFramePainter extends CustomPainter {
  const _ScanFramePainter(this.progress);
  final double progress;
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = HeyLaneColors.openGreen
      ..strokeWidth = 4
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    const length = 28.0;
    const radius = 18.0;
    final w = size.width, h = size.height;
    for (final entry in [
      (0.0, 0.0, 0.0),
      (w, 0.0, 1.5707963268),
      (w, h, 3.1415926536),
      (0.0, h, 4.7123889804),
    ]) {
      canvas.save();
      canvas.translate(entry.$1, entry.$2);
      canvas.rotate(entry.$3);
      canvas.drawPath(
        Path()
          ..moveTo(0, length)
          ..lineTo(0, radius)
          ..quadraticBezierTo(0, 0, radius, 0)
          ..lineTo(length, 0),
        paint,
      );
      canvas.restore();
    }
    final y = 12 + (h - 24) * progress;
    canvas.drawLine(
      Offset(12, y),
      Offset(w - 12, y),
      Paint()
        ..color = HeyLaneColors.openGreen.withValues(alpha: .6)
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_ScanFramePainter oldDelegate) =>
      oldDelegate.progress != progress;
}
