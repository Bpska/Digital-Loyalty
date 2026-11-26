import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';

/// TableQrScannerDialog: Live camera QR code scanner with manual fallback for dining tables.
class TableQrScannerDialog extends StatefulWidget {
  final String? initialTableCode;
  final Function(String tableCode, String? tableId) onTableSelected;

  const TableQrScannerDialog({
    super.key,
    this.initialTableCode,
    required this.onTableSelected,
  });

  static Future<Map<String, String>?> show(
    BuildContext context, {
    String? initialTableCode,
    required Function(String tableCode, String? tableId) onTableSelected,
  }) {
    return showModalBottomSheet<Map<String, String>>(
      context: context,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      builder: (_) => TableQrScannerDialog(
        initialTableCode: initialTableCode,
        onTableSelected: onTableSelected,
      ),
    );
  }

  @override
  State<TableQrScannerDialog> createState() => _TableQrScannerDialogState();
}

class _TableQrScannerDialogState extends State<TableQrScannerDialog>
    with SingleTickerProviderStateMixin {
  late final MobileScannerController _cameraController;
  late final TextEditingController _manualController;
  late final AnimationController _laserAnim;
  bool _isTorchOn = false;
  bool _isProcessing = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _manualController = TextEditingController(text: widget.initialTableCode ?? '');
    _cameraController = MobileScannerController(
      detectionSpeed: DetectionSpeed.normal,
      facing: CameraFacing.back,
      torchEnabled: false,
    );
    _laserAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _cameraController.dispose();
    _manualController.dispose();
    _laserAnim.dispose();
    super.dispose();
  }

  void _handleBarcode(BarcodeCapture capture) {
    if (_isProcessing) return;
    final barcode = capture.barcodes.firstOrNull?.rawValue?.trim();
    if (barcode == null || barcode.isEmpty) return;

    _processCode(barcode);
  }

  void _processCode(String rawCode) {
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
      if (uri != null && (uri.queryParameters.isNotEmpty || uri.scheme == 'heylane' || uri.scheme == 'http' || uri.scheme == 'https')) {
        final q = uri.queryParameters;
        tableId = q['tableId'] ?? q['id'];
        businessId = q['businessId'];
        branchId = q['branchId'];
        final rawTable = q['table'] ?? q['tableNumber'] ?? q['tableCode'] ?? q['tableName'];
        if (rawTable != null && rawTable.isNotEmpty) {
          tableCode = RegExp(r'^\d+$').hasMatch(rawTable) ? 'Table $rawTable' : rawTable;
        } else if (tableId != null && tableId.isNotEmpty) {
          final shortId = tableId.length > 4 ? tableId.substring(0, 4).toUpperCase() : tableId.toUpperCase();
          tableCode = 'Table $shortId';
        } else {
          tableCode = 'Dine-In Table';
        }
      } else if (rawCode.toLowerCase().contains('table')) {
        tableCode = rawCode;
      } else if (RegExp(r'^\d+$').hasMatch(rawCode)) {
        tableCode = 'Table $rawCode';
      }

      widget.onTableSelected(tableCode, tableId);
      Navigator.of(context).pop({
        'tableCode': tableCode,
        'tableId': tableId ?? '',
        if (businessId != null && businessId.isNotEmpty) 'businessId': businessId,
        if (branchId != null && branchId.isNotEmpty) 'branchId': branchId,
      });
    } catch (e) {
      setState(() {
        _isProcessing = false;
        _errorMessage = 'Could not resolve table QR. Please try again or enter manually.';
      });
    }
  }

  void _submitManual() {
    final text = _manualController.text.trim();
    if (text.isEmpty) {
      setState(() => _errorMessage = 'Please enter a table number');
      return;
    }
    final formatted = RegExp(r'^\d+$').hasMatch(text) ? 'Table $text' : text;
    widget.onTableSelected(formatted, null);
    Navigator.of(context).pop({'tableCode': formatted, 'tableId': ''});
  }

  @override
  Widget build(BuildContext context) {
    final height = MediaQuery.of(context).size.height;

    return Container(
      height: height * 0.85,
      decoration: const BoxDecoration(
        color: HeyLaneColors.night,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          // Header Bar
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Scan Table QR',
                      style: HeyLaneType.title2(color: HeyLaneColors.white),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Point camera at the QR stand on your table',
                      style: HeyLaneType.caption(color: Colors.white70),
                    ),
                  ],
                ),
                GestureDetector(
                  onTap: () => Navigator.of(context).pop(),
                  child: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Center(
                      child: Icon(Icons.close, color: Colors.white, size: 20),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Camera Viewport
          Expanded(
            child: Stack(
              alignment: Alignment.center,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 20),
                    decoration: BoxDecoration(
                      color: Colors.black,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: MobileScanner(
                      controller: _cameraController,
                      onDetect: _handleBarcode,
                      errorBuilder: (context, error, child) {
                        return Center(
                          child: Padding(
                            padding: const EdgeInsets.all(24),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.videocam_off, color: Colors.white54, size: 48),
                                const SizedBox(height: 12),
                                Text(
                                  'Camera permission is required',
                                  style: HeyLaneType.body(color: Colors.white),
                                  textAlign: TextAlign.center,
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'You can also enter your table number manually below.',
                                  style: HeyLaneType.caption(color: Colors.white70),
                                  textAlign: TextAlign.center,
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),

                // Targeting Reticle with Corner Accents
                Container(
                  width: 240,
                  height: 240,
                  decoration: BoxDecoration(
                    border: Border.all(color: HeyLaneColors.gold.withValues(alpha: 0.8), width: 2),
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),

                // Animated Laser Line
                AnimatedBuilder(
                  animation: _laserAnim,
                  builder: (context, _) {
                    return Positioned(
                      top: (height * 0.85 - 280) / 2 - 100 + (_laserAnim.value * 200),
                      child: Container(
                        width: 220,
                        height: 2.5,
                        decoration: BoxDecoration(
                          color: HeyLaneColors.gold,
                          boxShadow: [
                            BoxShadow(
                              color: HeyLaneColors.gold.withValues(alpha: 0.8),
                              blurRadius: 8,
                              spreadRadius: 2,
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),

                // Torch Toggle Button
                Positioned(
                  bottom: 24,
                  child: GestureDetector(
                    onTap: () async {
                      await _cameraController.toggleTorch();
                      setState(() => _isTorchOn = !_isTorchOn);
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.6),
                        borderRadius: HeyLaneRadius.borderFull,
                        border: Border.all(color: Colors.white24),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _isTorchOn ? Icons.flash_on : Icons.flash_off,
                            color: _isTorchOn ? HeyLaneColors.gold : Colors.white,
                            size: 18,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            _isTorchOn ? 'Torch On' : 'Torch Off',
                            style: HeyLaneType.caption(color: Colors.white),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                if (_isProcessing)
                  Container(
                    color: Colors.black54,
                    child: const Center(
                      child: CircularProgressIndicator(color: HeyLaneColors.gold),
                    ),
                  ),
              ],
            ),
          ),

          // Error banner
          if (_errorMessage != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
              child: Text(
                _errorMessage!,
                style: HeyLaneType.caption(color: Colors.redAccent),
                textAlign: TextAlign.center,
              ),
            ),

          // Manual Entry Section
          Container(
            padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(context).viewInsets.bottom + 20),
            color: const Color(0xFF0D241C),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    const Icon(Icons.table_restaurant_outlined, color: HeyLaneColors.gold, size: 18),
                    const SizedBox(width: 8),
                    Text(
                      'Or enter table number directly:',
                      style: HeyLaneType.label(color: Colors.white70),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        height: 48,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.1),
                          borderRadius: HeyLaneRadius.borderM,
                          border: Border.all(color: Colors.white24),
                        ),
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        alignment: Alignment.centerLeft,
                        child: TextField(
                          controller: _manualController,
                          style: HeyLaneType.body(color: Colors.white),
                          keyboardType: TextInputType.text,
                          decoration: const InputDecoration(
                            hintText: 'e.g. 1, 4, or Table 2',
                            hintStyle: TextStyle(color: Colors.white38),
                            border: InputBorder.none,
                            isDense: true,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    GestureDetector(
                      onTap: _submitManual,
                      child: Container(
                        height: 48,
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        decoration: BoxDecoration(
                          color: HeyLaneColors.emerald,
                          borderRadius: HeyLaneRadius.borderM,
                        ),
                        child: Center(
                          child: Text(
                            'Confirm',
                            style: HeyLaneType.label(color: Colors.white),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
