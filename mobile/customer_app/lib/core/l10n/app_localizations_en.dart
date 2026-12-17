// SDK localization delegates match the legacy Flutter widget types in use.
// ignore_for_file: deprecated_member_use

// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appName => 'ScanLoyal';

  @override
  String get signIn => 'Sign in';

  @override
  String get welcomeBack => 'Welcome back';

  @override
  String get signInSubtitle => 'Sign in to see your rewards and visits.';

  @override
  String get email => 'Email address';

  @override
  String get password => 'Password';

  @override
  String get forgotPassword => 'Forgot password?';

  @override
  String get createAccount => 'Create account';

  @override
  String get emailRequired => 'Enter your email address.';

  @override
  String get emailInvalid => 'Enter a valid email address.';

  @override
  String get passwordRequired => 'Enter your password.';

  @override
  String get passwordTooShort => 'Password must be at least 8 characters.';

  @override
  String get invalidCredentials =>
      'Incorrect email or password. Please try again.';

  @override
  String get genericError => 'Something went wrong. Please try again.';

  @override
  String get offlineAuth => 'Connect to the internet to sign in.';

  @override
  String get authComingSoon =>
      'This sign-in method is waiting for the customer API.';

  @override
  String get notifications => 'Notifications';

  @override
  String get scan => 'Scan';

  @override
  String get dashboardSubtitle =>
      'Your rewards, visits and offers in one place.';

  @override
  String helloCustomer(String name) {
    return 'Hi, $name';
  }

  @override
  String get businesses => 'Businesses';

  @override
  String get rewardsReady => 'Rewards ready';

  @override
  String get yourLoyalty => 'Your loyalty';

  @override
  String get readyRewards => 'Ready rewards';

  @override
  String get availableCoupons => 'Available coupons';

  @override
  String get recentActivity => 'Recent activity';

  @override
  String get viewAll => 'View all';

  @override
  String get history => 'History';

  @override
  String get noLoyaltyYet =>
      'Check in at a participating business to start earning.';

  @override
  String get noRewardsReady => 'Your next reward is getting closer.';

  @override
  String get noCoupons => 'There are no coupons available right now.';

  @override
  String updatedAt(String time) {
    return 'Updated at $time';
  }

  @override
  String get dashboardError => 'We couldn\'t load your loyalty dashboard.';

  @override
  String get retry => 'Try again';

  @override
  String get scanToCheckIn => 'Scan to check in';

  @override
  String get toggleTorch => 'Toggle flashlight';

  @override
  String get chooseFromGallery => 'Choose photo';

  @override
  String get enterCode => 'Enter code';

  @override
  String get enterCheckInCode => 'Enter check-in code';

  @override
  String get codeOrLink => 'Paste the QR code content or check-in link';

  @override
  String get continueLabel => 'Continue';

  @override
  String get alignQr => 'Align the QR code inside the frame';

  @override
  String get cameraPermissionMessage =>
      'Allow camera access to scan a business check-in QR code.';

  @override
  String get openSettings => 'Open settings';

  @override
  String get allowCamera => 'Allow camera';

  @override
  String get invalidQr => 'This isn\'t a valid ScanLoyal check-in code.';

  @override
  String get dailyLimitReached =>
      'You\'ve reached today\'s check-in limit for this business.';

  @override
  String get outsideCheckInArea => 'Move closer to the business and try again.';

  @override
  String get locationPermissionDenied =>
      'Location is needed to verify this check-in.';

  @override
  String get locationServicesDisabled =>
      'Turn on location services and try again.';

  @override
  String get checkInFailed =>
      'We couldn\'t complete your check-in. Please try again.';

  @override
  String get checkInSuccessful => 'Check-in successful!';

  @override
  String get scanAgain => 'Scan another code';

  @override
  String get points => 'Points';

  @override
  String get stamps => 'Stamps';

  @override
  String get rewardsAndPoints => 'Rewards & points';

  @override
  String get rewards => 'Rewards';

  @override
  String get all => 'All';

  @override
  String get noRewardsInCategory => 'No rewards in this category.';

  @override
  String get rewardLocked => 'Locked';

  @override
  String get rewardUnlocked => 'Unlocked';

  @override
  String get rewardRedeemed => 'Redeemed';

  @override
  String get rewardExpired => 'Expired';

  @override
  String get rewardCodeUnavailableOffline =>
      'Reward code is not available offline.';

  @override
  String get showAtCounter => 'Show at counter';

  @override
  String rewardQrSemantics(String code) {
    return 'Reward QR code $code';
  }

  @override
  String get copyCode => 'Copy code';

  @override
  String get codeCopied => 'Code copied';

  @override
  String get counterScanInstruction =>
      'Ask the counter staff to scan this code.';

  @override
  String get coupons => 'Coupons';

  @override
  String get claimCoupon => 'Claim coupon';

  @override
  String get showCode => 'Show code';

  @override
  String validUntil(String date) {
    return 'Valid until $date';
  }

  @override
  String eventStarts(String date) {
    return 'Event starts $date';
  }

  @override
  String get eventEnded => 'This event has ended.';

  @override
  String get couponClaimed => 'Coupon claimed! It is now in your vouchers.';

  @override
  String get couponClaimFailed =>
      'We could not claim this coupon. Please try again.';

  @override
  String get couponClaimOffline =>
      'Connect to the internet to claim this coupon.';

  @override
  String get couponCodeUnavailableOffline =>
      'Coupon code is not available offline.';

  @override
  String couponQrSemantics(String code) {
    return 'Coupon QR code $code';
  }

  @override
  String percentOff(String value) {
    return '$value% OFF';
  }

  @override
  String amountOff(String value) {
    return '₹$value OFF';
  }

  @override
  String get visits => 'Visits';

  @override
  String get loyaltyHistory => 'Loyalty history';

  @override
  String get filterBusiness => 'Filter by business';

  @override
  String get allBusinesses => 'All businesses';

  @override
  String get noVisitsYet =>
      'No visits yet. Scan a business QR code to check in.';

  @override
  String get noLoyaltyHistory => 'No loyalty activity yet.';

  @override
  String get loadMore => 'Load more';

  @override
  String get pending => 'Pending';

  @override
  String get approved => 'Approved';

  @override
  String get rejected => 'Rejected';

  @override
  String get nearbyBranches => 'Nearby branches';

  @override
  String get mapView => 'Map view';

  @override
  String get listView => 'List view';

  @override
  String get noNearbyBranches => 'No nearby branches found.';

  @override
  String distanceAway(String distance) {
    return '$distance km away';
  }

  @override
  String get call => 'Call';

  @override
  String get directions => 'Directions';

  @override
  String get markAllRead => 'Mark all read';

  @override
  String get clearAll => 'Clear all';

  @override
  String get noNotifications => 'No notifications yet.';

  @override
  String get reviewBusiness => 'Review this business';

  @override
  String get rateYourVisit => 'Rate your visit';

  @override
  String suggestedReviews(String rating) {
    return 'Suggested reviews for your $rating-star rating';
  }

  @override
  String get useThisReview => 'Use this review';

  @override
  String get reviewSelected => 'Review suggestion selected';

  @override
  String get copyReview => 'Copy review';

  @override
  String get openGoogleReviews => 'Open Google Reviews';

  @override
  String get reviewGenerationFailed => 'Could not load review suggestions.';

  @override
  String get profile => 'Profile';

  @override
  String get name => 'Name';

  @override
  String get saveChanges => 'Save changes';

  @override
  String get helpSupport => 'Help & support';

  @override
  String get supportMessage => 'How can we help?';

  @override
  String get sendSupport => 'Send support request';

  @override
  String get changePassword => 'Change password';

  @override
  String get currentPassword => 'Current password';

  @override
  String get newPassword => 'New password';

  @override
  String get logout => 'Log out';

  @override
  String get deleteAccount => 'Delete account';

  @override
  String get confirmPhone => 'Confirm phone number';

  @override
  String get cancel => 'Cancel';

  @override
  String get deleteForever => 'Delete forever';
}
