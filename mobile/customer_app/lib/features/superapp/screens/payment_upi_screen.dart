import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class PaymentUpiScreen extends ConsumerWidget {
  const PaymentUpiScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final balances = ref.watch(userBalanceProvider);

    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.darkHeaderGreen),
          onPressed: () {
            ref.read(bottomNavIndexProvider.notifier).state = 0;
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else if (context.canPop()) {
              context.pop();
            }
          },
        ),
        title: Text(
          'SuperApp Pay & UPI',
          style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18),
        ),
        actions: [
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('UPI Soundbox notifications: Active')),
              );
            },
            icon: const Icon(Icons.volume_up_rounded, color: SuperAppTheme.darkHeaderGreen),
          ),
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('UPI Security PIN: Verified')),
              );
            },
            icon: const Icon(Icons.shield_outlined, color: SuperAppTheme.darkHeaderGreen),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
        physics: const BouncingScrollPhysics(),
        children: [
          // 1. Primary Wallet & UPI Balance Card (Emerald Gradient)
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [SuperAppTheme.primaryEmerald, SuperAppTheme.darkHeaderGreen],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
              boxShadow: SuperAppTheme.glowShadowEmerald,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.account_balance_wallet_rounded, color: Colors.white, size: 22),
                        const SizedBox(width: 8),
                        Text(
                          'SuperApp Universal Wallet',
                          style: SuperAppTheme.bodySmall.copyWith(
                            color: Colors.white.withOpacity(0.9),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.bolt, color: SuperAppTheme.warmYellowDeal, size: 14),
                          Text('Auto-Topup', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  '₹${balances.walletBalance.toStringAsFixed(2)}',
                  style: SuperAppTheme.headlineLarge.copyWith(
                    color: Colors.white,
                    fontSize: 32,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'UPI ID: user98610@superpay • Linked to HDFC Bank **** 4892',
                  style: TextStyle(color: Colors.white.withOpacity(0.85), fontSize: 11),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Add Money: Select Payment Mode (UPI / NetBanking)')),
                          );
                        },
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: const Text('Add Money'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: SuperAppTheme.darkHeaderGreen,
                          shape: const StadiumBorder(),
                          elevation: 0,
                          textStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Ready to Scan Any BharatQR / UPI code')),
                          );
                        },
                        icon: const Icon(Icons.qr_code_scanner_rounded, size: 18, color: Colors.white),
                        label: const Text('Scan QR', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13)),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: Colors.white, width: 1.5),
                          shape: const StadiumBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // 2. BharatPerks Universal Loyalty Coins Banner
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF9C4),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: SuperAppTheme.warmYellowDeal, width: 1.5),
              boxShadow: SuperAppTheme.softShadow,
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: const BoxDecoration(
                    color: SuperAppTheme.warmYellowDeal,
                    shape: BoxShape.circle,
                  ),
                  child: const Text('🪙', style: TextStyle(fontSize: 24)),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            '${balances.loyaltyCoins} Coins',
                            style: SuperAppTheme.titleLarge.copyWith(fontWeight: FontWeight.w900, color: const Color(0xFF5D4037)),
                          ),
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: SuperAppTheme.primaryEmerald,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: const Text('Worth ₹125', style: TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.w800)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      const Text(
                        'Redeemable instantly across food, stays, and cab rides in Odisha',
                        style: TextStyle(fontSize: 11, color: Color(0xFF5D4037)),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Coin Catalog: 1,250 Coins ready to redeem')),
                    );
                  },
                  child: const Text('Redeem', style: TextStyle(color: Color(0xFFE65100), fontWeight: FontWeight.w800)),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // 3. Quick UPI Transfer Actions Grid
          Text('Send & Transfer Money', style: SuperAppTheme.titleLarge),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildUpiActionTile(context, icon: Icons.qr_code_2_rounded, label: 'Scan\nUPI QR', color: SuperAppTheme.squircleMintTint),
              _buildUpiActionTile(context, icon: Icons.contact_phone_rounded, label: 'To Mobile\nContact', color: const Color(0xFFE3F2FD)),
              _buildUpiActionTile(context, icon: Icons.account_balance_rounded, label: 'To Bank\nAccount', color: const Color(0xFFEDE7F6)),
              _buildUpiActionTile(context, icon: Icons.receipt_rounded, label: 'Self\nTransfer', color: const Color(0xFFFFF3E0)),
            ],
          ),

          const SizedBox(height: 22),

          // 4. Utility Bill Payments (Bhubaneswar Local)
          Text('Bills & Recharges (Odisha)', style: SuperAppTheme.titleLarge),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: SuperAppTheme.surfaceWhite,
              borderRadius: BorderRadius.circular(18),
              boxShadow: SuperAppTheme.softShadow,
              border: Border.all(color: SuperAppTheme.dividerColor),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _buildBillItem(Icons.flash_on_rounded, 'TPCODL\nElectricity'),
                _buildBillItem(Icons.water_drop_rounded, 'WATCO\nWater'),
                _buildBillItem(Icons.propane_tank_rounded, 'Indane\nGas'),
                _buildBillItem(Icons.directions_car_rounded, 'Mo Bus\nPass'),
                _buildBillItem(Icons.wifi_rounded, 'BSNL\nFiber'),
              ],
            ),
          ),

          const SizedBox(height: 22),

          // 5. Recent Transaction History
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Recent Transactions', style: SuperAppTheme.titleLarge),
              Text('See Passbook', style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.primaryEmerald, fontWeight: FontWeight.w700)),
            ],
          ),
          const SizedBox(height: 10),
          _buildTransactionTile(
            merchant: 'Bocca Café - Master Canteen',
            subtitle: 'Table #04 Dine-In • 10% Discount applied',
            time: 'Today, 1:45 PM',
            amount: '-₹490.00',
            isDebit: true,
            coins: '+49 Coins',
          ),
          _buildTransactionTile(
            merchant: 'Wallet Top-Up (UPI Auto-Add)',
            subtitle: 'From HDFC Bank **** 4892',
            time: 'Today, 11:20 AM',
            amount: '+₹500.00',
            isDebit: false,
          ),
          _buildTransactionTile(
            merchant: 'City Auto (Patia Stand to Airport)',
            subtitle: 'Ride #OD-RIDE-9812 • Completed',
            time: 'Yesterday',
            amount: '-₹180.00',
            isDebit: true,
            coins: '+18 Coins',
          ),
          _buildTransactionTile(
            merchant: 'Mayfair Lagoon Stay Deposit',
            subtitle: 'Executive Suite 2 Nights',
            time: '21 Oct 2026',
            amount: '-₹8,500.00',
            isDebit: true,
            coins: '+850 Coins',
          ),
        ],
      ),
    );
  }

  Widget _buildUpiActionTile(BuildContext context, {required IconData icon, required String label, required Color color}) {
    return InkWell(
      onTap: () {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Selected: ${label.replaceAll('\n', ' ')}')),
        );
      },
      borderRadius: BorderRadius.circular(16),
      child: Column(
        children: [
          Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(icon, color: SuperAppTheme.darkHeaderGreen, size: 28),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, height: 1.2),
          ),
        ],
      ),
    );
  }

  Widget _buildBillItem(IconData icon, String label) {
    return Column(
      children: [
        CircleAvatar(
          radius: 20,
          backgroundColor: SuperAppTheme.squircleMintTint,
          child: Icon(icon, color: SuperAppTheme.primaryEmerald, size: 20),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, height: 1.2),
        ),
      ],
    );
  }

  Widget _buildTransactionTile({
    required String merchant,
    required String subtitle,
    required String time,
    required String amount,
    required bool isDebit,
    String? coins,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: SuperAppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        boxShadow: SuperAppTheme.softShadow,
        border: Border.all(color: SuperAppTheme.dividerColor),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: isDebit ? const Color(0xFFFFEBEE) : SuperAppTheme.squircleMintTint,
            child: Icon(
              isDebit ? Icons.arrow_upward_rounded : Icons.arrow_downward_rounded,
              color: isDebit ? Colors.red.shade700 : SuperAppTheme.primaryEmerald,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(merchant, style: SuperAppTheme.titleMedium.copyWith(fontSize: 13, fontWeight: FontWeight.w700)),
                const SizedBox(height: 2),
                Text(subtitle, style: SuperAppTheme.bodySmall.copyWith(fontSize: 11)),
                const SizedBox(height: 2),
                Text(time, style: const TextStyle(fontSize: 10, color: SuperAppTheme.textLight)),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                amount,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: isDebit ? SuperAppTheme.textDark : SuperAppTheme.primaryEmerald,
                ),
              ),
              if (coins != null)
                Container(
                  margin: const EdgeInsets.only(top: 4),
                  padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF9C4),
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    coins,
                    style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: Color(0xFFE65100)),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
