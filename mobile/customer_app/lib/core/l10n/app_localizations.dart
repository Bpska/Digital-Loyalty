// SDK localization delegates match the legacy Flutter widget types in use.
// ignore_for_file: deprecated_member_use

import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('en')];

  /// No description provided for @appName.
  ///
  /// In en, this message translates to:
  /// **'ScanLoyal'**
  String get appName;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'Sign in'**
  String get signIn;

  /// No description provided for @welcomeBack.
  ///
  /// In en, this message translates to:
  /// **'Welcome back'**
  String get welcomeBack;

  /// No description provided for @signInSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in to see your rewards and visits.'**
  String get signInSubtitle;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email address'**
  String get email;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @forgotPassword.
  ///
  /// In en, this message translates to:
  /// **'Forgot password?'**
  String get forgotPassword;

  /// No description provided for @createAccount.
  ///
  /// In en, this message translates to:
  /// **'Create account'**
  String get createAccount;

  /// No description provided for @emailRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your email address.'**
  String get emailRequired;

  /// No description provided for @emailInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid email address.'**
  String get emailInvalid;

  /// No description provided for @passwordRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your password.'**
  String get passwordRequired;

  /// No description provided for @passwordTooShort.
  ///
  /// In en, this message translates to:
  /// **'Password must be at least 8 characters.'**
  String get passwordTooShort;

  /// No description provided for @invalidCredentials.
  ///
  /// In en, this message translates to:
  /// **'Incorrect email or password. Please try again.'**
  String get invalidCredentials;

  /// No description provided for @genericError.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again.'**
  String get genericError;

  /// No description provided for @offlineAuth.
  ///
  /// In en, this message translates to:
  /// **'Connect to the internet to sign in.'**
  String get offlineAuth;

  /// No description provided for @authComingSoon.
  ///
  /// In en, this message translates to:
  /// **'This sign-in method is waiting for the customer API.'**
  String get authComingSoon;

  /// No description provided for @notifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifications;

  /// No description provided for @scan.
  ///
  /// In en, this message translates to:
  /// **'Scan'**
  String get scan;

  /// No description provided for @dashboardSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Your rewards, visits and offers in one place.'**
  String get dashboardSubtitle;

  /// No description provided for @helloCustomer.
  ///
  /// In en, this message translates to:
  /// **'Hi, {name}'**
  String helloCustomer(String name);

  /// No description provided for @businesses.
  ///
  /// In en, this message translates to:
  /// **'Businesses'**
  String get businesses;

  /// No description provided for @rewardsReady.
  ///
  /// In en, this message translates to:
  /// **'Rewards ready'**
  String get rewardsReady;

  /// No description provided for @yourLoyalty.
  ///
  /// In en, this message translates to:
  /// **'Your loyalty'**
  String get yourLoyalty;

  /// No description provided for @readyRewards.
  ///
  /// In en, this message translates to:
  /// **'Ready rewards'**
  String get readyRewards;

  /// No description provided for @availableCoupons.
  ///
  /// In en, this message translates to:
  /// **'Available coupons'**
  String get availableCoupons;

  /// No description provided for @recentActivity.
  ///
  /// In en, this message translates to:
  /// **'Recent activity'**
  String get recentActivity;

  /// No description provided for @viewAll.
  ///
  /// In en, this message translates to:
  /// **'View all'**
  String get viewAll;

  /// No description provided for @history.
  ///
  /// In en, this message translates to:
  /// **'History'**
  String get history;

  /// No description provided for @noLoyaltyYet.
  ///
  /// In en, this message translates to:
  /// **'Check in at a participating business to start earning.'**
  String get noLoyaltyYet;

  /// No description provided for @noRewardsReady.
  ///
  /// In en, this message translates to:
  /// **'Your next reward is getting closer.'**
  String get noRewardsReady;

  /// No description provided for @noCoupons.
  ///
  /// In en, this message translates to:
  /// **'There are no coupons available right now.'**
  String get noCoupons;

  /// No description provided for @updatedAt.
  ///
  /// In en, this message translates to:
  /// **'Updated at {time}'**
  String updatedAt(String time);

  /// No description provided for @dashboardError.
  ///
  /// In en, this message translates to:
  /// **'We couldn\'t load your loyalty dashboard.'**
  String get dashboardError;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get retry;

  /// No description provided for @scanToCheckIn.
  ///
  /// In en, this message translates to:
  /// **'Scan to check in'**
  String get scanToCheckIn;

  /// No description provided for @toggleTorch.
  ///
  /// In en, this message translates to:
  /// **'Toggle flashlight'**
  String get toggleTorch;

  /// No description provided for @chooseFromGallery.
  ///
  /// In en, this message translates to:
  /// **'Choose photo'**
  String get chooseFromGallery;

  /// No description provided for @enterCode.
  ///
  /// In en, this message translates to:
  /// **'Enter code'**
  String get enterCode;

  /// No description provided for @enterCheckInCode.
  ///
  /// In en, this message translates to:
  /// **'Enter check-in code'**
  String get enterCheckInCode;

  /// No description provided for @codeOrLink.
  ///
  /// In en, this message translates to:
  /// **'Paste the QR code content or check-in link'**
  String get codeOrLink;

  /// No description provided for @continueLabel.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get continueLabel;

  /// No description provided for @alignQr.
  ///
  /// In en, this message translates to:
  /// **'Align the QR code inside the frame'**
  String get alignQr;

  /// No description provided for @cameraPermissionMessage.
  ///
  /// In en, this message translates to:
  /// **'Allow camera access to scan a business check-in QR code.'**
  String get cameraPermissionMessage;

  /// No description provided for @openSettings.
  ///
  /// In en, this message translates to:
  /// **'Open settings'**
  String get openSettings;

  /// No description provided for @allowCamera.
  ///
  /// In en, this message translates to:
  /// **'Allow camera'**
  String get allowCamera;

  /// No description provided for @invalidQr.
  ///
  /// In en, this message translates to:
  /// **'This isn\'t a valid ScanLoyal check-in code.'**
  String get invalidQr;

  /// No description provided for @dailyLimitReached.
  ///
  /// In en, this message translates to:
  /// **'You\'ve reached today\'s check-in limit for this business.'**
  String get dailyLimitReached;

  /// No description provided for @outsideCheckInArea.
  ///
  /// In en, this message translates to:
  /// **'Move closer to the business and try again.'**
  String get outsideCheckInArea;

  /// No description provided for @locationPermissionDenied.
  ///
  /// In en, this message translates to:
  /// **'Location is needed to verify this check-in.'**
  String get locationPermissionDenied;

  /// No description provided for @locationServicesDisabled.
  ///
  /// In en, this message translates to:
  /// **'Turn on location services and try again.'**
  String get locationServicesDisabled;

  /// No description provided for @checkInFailed.
  ///
  /// In en, this message translates to:
  /// **'We couldn\'t complete your check-in. Please try again.'**
  String get checkInFailed;

  /// No description provided for @checkInSuccessful.
  ///
  /// In en, this message translates to:
  /// **'Check-in successful!'**
  String get checkInSuccessful;

  /// No description provided for @scanAgain.
  ///
  /// In en, this message translates to:
  /// **'Scan another code'**
  String get scanAgain;

  /// No description provided for @points.
  ///
  /// In en, this message translates to:
  /// **'Points'**
  String get points;

  /// No description provided for @stamps.
  ///
  /// In en, this message translates to:
  /// **'Stamps'**
  String get stamps;

  /// No description provided for @rewardsAndPoints.
  ///
  /// In en, this message translates to:
  /// **'Rewards & points'**
  String get rewardsAndPoints;

  /// No description provided for @rewards.
  ///
  /// In en, this message translates to:
  /// **'Rewards'**
  String get rewards;

  /// No description provided for @all.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get all;

  /// No description provided for @noRewardsInCategory.
  ///
  /// In en, this message translates to:
  /// **'No rewards in this category.'**
  String get noRewardsInCategory;

  /// No description provided for @rewardLocked.
  ///
  /// In en, this message translates to:
  /// **'Locked'**
  String get rewardLocked;

  /// No description provided for @rewardUnlocked.
  ///
  /// In en, this message translates to:
  /// **'Unlocked'**
  String get rewardUnlocked;

  /// No description provided for @rewardRedeemed.
  ///
  /// In en, this message translates to:
  /// **'Redeemed'**
  String get rewardRedeemed;

  /// No description provided for @rewardExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get rewardExpired;

  /// No description provided for @rewardCodeUnavailableOffline.
  ///
  /// In en, this message translates to:
  /// **'Reward code is not available offline.'**
  String get rewardCodeUnavailableOffline;

  /// No description provided for @showAtCounter.
  ///
  /// In en, this message translates to:
  /// **'Show at counter'**
  String get showAtCounter;

  /// No description provided for @rewardQrSemantics.
  ///
  /// In en, this message translates to:
  /// **'Reward QR code {code}'**
  String rewardQrSemantics(String code);

  /// No description provided for @copyCode.
  ///
  /// In en, this message translates to:
  /// **'Copy code'**
  String get copyCode;

  /// No description provided for @codeCopied.
  ///
  /// In en, this message translates to:
  /// **'Code copied'**
  String get codeCopied;

  /// No description provided for @counterScanInstruction.
  ///
  /// In en, this message translates to:
  /// **'Ask the counter staff to scan this code.'**
  String get counterScanInstruction;

  /// No description provided for @coupons.
  ///
  /// In en, this message translates to:
  /// **'Coupons'**
  String get coupons;

  /// No description provided for @claimCoupon.
  ///
  /// In en, this message translates to:
  /// **'Claim coupon'**
  String get claimCoupon;

  /// No description provided for @showCode.
  ///
  /// In en, this message translates to:
  /// **'Show code'**
  String get showCode;

  /// No description provided for @validUntil.
  ///
  /// In en, this message translates to:
  /// **'Valid until {date}'**
  String validUntil(String date);

  /// No description provided for @eventStarts.
  ///
  /// In en, this message translates to:
  /// **'Event starts {date}'**
  String eventStarts(String date);

  /// No description provided for @eventEnded.
  ///
  /// In en, this message translates to:
  /// **'This event has ended.'**
  String get eventEnded;

  /// No description provided for @couponClaimed.
  ///
  /// In en, this message translates to:
  /// **'Coupon claimed! It is now in your vouchers.'**
  String get couponClaimed;

  /// No description provided for @couponClaimFailed.
  ///
  /// In en, this message translates to:
  /// **'We could not claim this coupon. Please try again.'**
  String get couponClaimFailed;

  /// No description provided for @couponClaimOffline.
  ///
  /// In en, this message translates to:
  /// **'Connect to the internet to claim this coupon.'**
  String get couponClaimOffline;

  /// No description provided for @couponCodeUnavailableOffline.
  ///
  /// In en, this message translates to:
  /// **'Coupon code is not available offline.'**
  String get couponCodeUnavailableOffline;

  /// No description provided for @couponQrSemantics.
  ///
  /// In en, this message translates to:
  /// **'Coupon QR code {code}'**
  String couponQrSemantics(String code);

  /// No description provided for @percentOff.
  ///
  /// In en, this message translates to:
  /// **'{value}% OFF'**
  String percentOff(String value);

  /// No description provided for @amountOff.
  ///
  /// In en, this message translates to:
  /// **'₹{value} OFF'**
  String amountOff(String value);

  /// No description provided for @visits.
  ///
  /// In en, this message translates to:
  /// **'Visits'**
  String get visits;

  /// No description provided for @loyaltyHistory.
  ///
  /// In en, this message translates to:
  /// **'Loyalty history'**
  String get loyaltyHistory;

  /// No description provided for @filterBusiness.
  ///
  /// In en, this message translates to:
  /// **'Filter by business'**
  String get filterBusiness;

  /// No description provided for @allBusinesses.
  ///
  /// In en, this message translates to:
  /// **'All businesses'**
  String get allBusinesses;

  /// No description provided for @noVisitsYet.
  ///
  /// In en, this message translates to:
  /// **'No visits yet. Scan a business QR code to check in.'**
  String get noVisitsYet;

  /// No description provided for @noLoyaltyHistory.
  ///
  /// In en, this message translates to:
  /// **'No loyalty activity yet.'**
  String get noLoyaltyHistory;

  /// No description provided for @loadMore.
  ///
  /// In en, this message translates to:
  /// **'Load more'**
  String get loadMore;

  /// No description provided for @pending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get pending;

  /// No description provided for @approved.
  ///
  /// In en, this message translates to:
  /// **'Approved'**
  String get approved;

  /// No description provided for @rejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get rejected;

  /// No description provided for @nearbyBranches.
  ///
  /// In en, this message translates to:
  /// **'Nearby branches'**
  String get nearbyBranches;

  /// No description provided for @mapView.
  ///
  /// In en, this message translates to:
  /// **'Map view'**
  String get mapView;

  /// No description provided for @listView.
  ///
  /// In en, this message translates to:
  /// **'List view'**
  String get listView;

  /// No description provided for @noNearbyBranches.
  ///
  /// In en, this message translates to:
  /// **'No nearby branches found.'**
  String get noNearbyBranches;

  /// No description provided for @distanceAway.
  ///
  /// In en, this message translates to:
  /// **'{distance} km away'**
  String distanceAway(String distance);

  /// No description provided for @call.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get call;

  /// No description provided for @directions.
  ///
  /// In en, this message translates to:
  /// **'Directions'**
  String get directions;

  /// No description provided for @markAllRead.
  ///
  /// In en, this message translates to:
  /// **'Mark all read'**
  String get markAllRead;

  /// No description provided for @clearAll.
  ///
  /// In en, this message translates to:
  /// **'Clear all'**
  String get clearAll;

  /// No description provided for @noNotifications.
  ///
  /// In en, this message translates to:
  /// **'No notifications yet.'**
  String get noNotifications;

  /// No description provided for @reviewBusiness.
  ///
  /// In en, this message translates to:
  /// **'Review this business'**
  String get reviewBusiness;

  /// No description provided for @rateYourVisit.
  ///
  /// In en, this message translates to:
  /// **'Rate your visit'**
  String get rateYourVisit;

  /// No description provided for @suggestedReviews.
  ///
  /// In en, this message translates to:
  /// **'Suggested reviews for your {rating}-star rating'**
  String suggestedReviews(String rating);

  /// No description provided for @useThisReview.
  ///
  /// In en, this message translates to:
  /// **'Use this review'**
  String get useThisReview;

  /// No description provided for @reviewSelected.
  ///
  /// In en, this message translates to:
  /// **'Review suggestion selected'**
  String get reviewSelected;

  /// No description provided for @copyReview.
  ///
  /// In en, this message translates to:
  /// **'Copy review'**
  String get copyReview;

  /// No description provided for @openGoogleReviews.
  ///
  /// In en, this message translates to:
  /// **'Open Google Reviews'**
  String get openGoogleReviews;

  /// No description provided for @reviewGenerationFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load review suggestions.'**
  String get reviewGenerationFailed;

  /// No description provided for @profile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get profile;

  /// No description provided for @name.
  ///
  /// In en, this message translates to:
  /// **'Name'**
  String get name;

  /// No description provided for @saveChanges.
  ///
  /// In en, this message translates to:
  /// **'Save changes'**
  String get saveChanges;

  /// No description provided for @helpSupport.
  ///
  /// In en, this message translates to:
  /// **'Help & support'**
  String get helpSupport;

  /// No description provided for @supportMessage.
  ///
  /// In en, this message translates to:
  /// **'How can we help?'**
  String get supportMessage;

  /// No description provided for @sendSupport.
  ///
  /// In en, this message translates to:
  /// **'Send support request'**
  String get sendSupport;

  /// No description provided for @changePassword.
  ///
  /// In en, this message translates to:
  /// **'Change password'**
  String get changePassword;

  /// No description provided for @currentPassword.
  ///
  /// In en, this message translates to:
  /// **'Current password'**
  String get currentPassword;

  /// No description provided for @newPassword.
  ///
  /// In en, this message translates to:
  /// **'New password'**
  String get newPassword;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'Log out'**
  String get logout;

  /// No description provided for @deleteAccount.
  ///
  /// In en, this message translates to:
  /// **'Delete account'**
  String get deleteAccount;

  /// No description provided for @confirmPhone.
  ///
  /// In en, this message translates to:
  /// **'Confirm phone number'**
  String get confirmPhone;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @deleteForever.
  ///
  /// In en, this message translates to:
  /// **'Delete forever'**
  String get deleteForever;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
