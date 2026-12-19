import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

/// Standard TextInput:
/// - Height: 52–60, radius 16–18, white, text 16+.
/// - Visible label above field (13/600). Placeholders show only a hint.
/// - Focus: 2pt emerald ring + soft emerald shadow.
class HeyLaneTextInput extends StatefulWidget {
  final String label;
  final String? hint;
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final TextInputType keyboardType;
  final bool obscureText;
  final bool isPassword;
  final HeyLaneIconName? prefixIcon;
  final Widget? suffix;
  final String? errorText;

  const HeyLaneTextInput({
    super.key,
    required this.label,
    this.hint,
    this.controller,
    this.onChanged,
    this.keyboardType = TextInputType.text,
    this.obscureText = false,
    this.isPassword = false,
    this.prefixIcon,
    this.suffix,
    this.errorText,
  });

  @override
  State<HeyLaneTextInput> createState() => _HeyLaneTextInputState();
}

class _HeyLaneTextInputState extends State<HeyLaneTextInput> {
  final FocusNode _focusNode = FocusNode();
  bool _isFocused = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(() {
      setState(() {
        _isFocused = _focusNode.hasFocus;
      });
    });
  }

  @override
  void dispose() {
    _focusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          context.tr(widget.label),
          style: HeyLaneType.label(color: context.heyLane.secondaryText),
        ),
        const SizedBox(height: 6),
        AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          height: 54,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: widget.errorText != null
                  ? HeyLaneColors.danger
                  : _isFocused
                  ? HeyLaneColors.emerald
                  : context.heyLane.border,
              width: _isFocused ? 2.0 : 1.0,
            ),
            boxShadow: _isFocused
                ? [
                    BoxShadow(
                      color: HeyLaneColors.emerald.withValues(alpha: 0.16),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ]
                : null,
          ),
          child: Row(
            children: [
              if (widget.prefixIcon != null) ...[
                HeyLaneIcon(
                  widget.prefixIcon!,
                  size: 20,
                  color: _isFocused
                      ? HeyLaneColors.emerald
                      : context.heyLane.muted,
                ),
                const SizedBox(width: 12),
              ],
              Expanded(
                child: TextField(
                  focusNode: _focusNode,
                  controller: widget.controller,
                  onChanged: widget.onChanged,
                  keyboardType: widget.keyboardType,
                  obscureText: widget.obscureText,
                  autocorrect: !(widget.isPassword || widget.obscureText),
                  enableSuggestions: !(widget.isPassword || widget.obscureText),
                  style: HeyLaneType.input(color: context.heyLane.text),
                  decoration: InputDecoration(
                    hintText: widget.hint == null
                        ? null
                        : context.tr(widget.hint!),
                    hintStyle: HeyLaneType.body(color: context.heyLane.subtle),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    contentPadding: EdgeInsets.zero,
                  ),
                ),
              ),
              if (widget.suffix != null) widget.suffix!,
            ],
          ),
        ),
        if (widget.errorText != null) ...[
          const SizedBox(height: 4),
          Text(
            widget.errorText!,
            style: HeyLaneType.caption(color: HeyLaneColors.danger),
          ),
        ],
      ],
    );
  }
}

/// PhoneInput: country segment "IN +91 ⌄" + number field. Numeric keyboard.
class HeyLanePhoneInput extends StatelessWidget {
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final String? errorText;

  const HeyLanePhoneInput({
    super.key,
    this.controller,
    this.onChanged,
    this.errorText,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          context.tr('Mobile Number'),
          style: HeyLaneType.label(color: context.heyLane.secondaryText),
        ),
        const SizedBox(height: 6),
        Container(
          height: 54,
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: errorText != null
                  ? HeyLaneColors.danger
                  : context.heyLane.border,
              width: 1.0,
            ),
          ),
          child: Row(
            children: [
              // Country segment "IN +91 ⌄"
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  border: Border(
                    right: BorderSide(color: context.heyLane.border),
                  ),
                ),
                child: Row(
                  children: [
                    Text(
                      '🇮🇳  +91',
                      style: HeyLaneType.label(color: context.heyLane.text),
                    ),
                    const SizedBox(width: 4),
                    HeyLaneIcon(
                      HeyLaneIconName.uiChevronDown,
                      size: 14,
                      color: context.heyLane.subtle,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              // Phone number input
              Expanded(
                child: TextField(
                  controller: controller,
                  onChanged: onChanged,
                  keyboardType: TextInputType.phone,
                  inputFormatters: [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(10),
                  ],
                  style: HeyLaneType.input(color: context.heyLane.text),
                  decoration: InputDecoration(
                    hintText: '98765 43210',
                    hintStyle: HeyLaneType.body(color: context.heyLane.subtle),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    contentPadding: EdgeInsets.zero,
                  ),
                ),
              ),
            ],
          ),
        ),
        if (errorText != null) ...[
          const SizedBox(height: 4),
          Text(
            errorText!,
            style: HeyLaneType.caption(color: HeyLaneColors.danger),
          ),
        ],
      ],
    );
  }
}

/// CodeInput: 6 boxes, 60 tall, gap 8.
/// Current box has an emerald ring + caret.
class HeyLaneCodeInput extends StatefulWidget {
  final int length;
  final ValueChanged<String>? onCompleted;
  final ValueChanged<String>? onChanged;

  const HeyLaneCodeInput({
    super.key,
    this.length = 6,
    this.onCompleted,
    this.onChanged,
  });

  @override
  State<HeyLaneCodeInput> createState() => _HeyLaneCodeInputState();
}

class _HeyLaneCodeInputState extends State<HeyLaneCodeInput> {
  late List<TextEditingController> _controllers;
  late List<FocusNode> _focusNodes;

  @override
  void initState() {
    super.initState();
    _controllers = List.generate(widget.length, (_) => TextEditingController());
    _focusNodes = List.generate(widget.length, (_) => FocusNode());
  }

  @override
  void dispose() {
    for (var c in _controllers) {
      c.dispose();
    }
    for (var f in _focusNodes) {
      f.dispose();
    }
    super.dispose();
  }

  String get _currentCode => _controllers.map((c) => c.text).join();

  void _onDigitChanged(int index, String value) {
    if (value.isNotEmpty) {
      if (index < widget.length - 1) {
        _focusNodes[index + 1].requestFocus();
      } else {
        _focusNodes[index].unfocus();
        widget.onCompleted?.call(_currentCode);
      }
    } else {
      if (index > 0) {
        _focusNodes[index - 1].requestFocus();
      }
    }
    widget.onChanged?.call(_currentCode);
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (widget.length == 0) return const SizedBox.shrink();
        const gap = 6.0;
        const touch = ResponsiveLayout.minTouchTarget;
        final possible = ResponsiveLayout.columns(
          constraints,
          minItemWidth: touch,
          gap: gap,
          maxColumns: widget.length,
        );
        final rows = (widget.length / possible).ceil();
        final columns = (widget.length / rows).ceil();
        final width = ((constraints.maxWidth - gap * (columns - 1)) / columns)
            .clamp(touch, 64.0);
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: List.generate(widget.length, (index) {
            final isFocused = _focusNodes[index].hasFocus;
            final hasValue = _controllers[index].text.isNotEmpty;

            return AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: width,
              constraints: const BoxConstraints(minHeight: 60),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isFocused
                      ? HeyLaneColors.emerald
                      : hasValue
                      ? context.heyLane.secondaryText
                      : context.heyLane.border,
                  width: isFocused ? 2.0 : 1.0,
                ),
                boxShadow: isFocused
                    ? [
                        BoxShadow(
                          color: HeyLaneColors.emerald.withValues(alpha: 0.20),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ]
                    : null,
              ),
              child: TextField(
                controller: _controllers[index],
                focusNode: _focusNodes[index],
                textAlign: TextAlign.center,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(1),
                ],
                style: HeyLaneType.title1(color: context.heyLane.text),
                decoration: const InputDecoration(
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  contentPadding: EdgeInsets.zero,
                ),
                onChanged: (val) => _onDigitChanged(index, val),
              ),
            );
          }),
        );
      },
    );
  }
}
