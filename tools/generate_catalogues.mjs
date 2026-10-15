import fs from 'fs';
import path from 'path';

const screensOutput = JSON.parse(
  fs.readFileSync(
    'C:/Users/bpska/.gemini/antigravity-ide/brain/7c48ce28-ee22-495c-8117-f91ed5311a5d/.system_generated/steps/503/output.txt',
    'utf-8'
  )
);

const screens = screensOutput.screens || [];

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '_')
    .replace(/^-+|-+$/g, '');
}

// Categorize screens into feature domains
function getFeature(title) {
  const t = title.toLowerCase();
  if (t.includes('splash') || t.includes('intro') || t.includes('carousel') || t.includes('login') || t.includes('sign up') || t.includes('otp') || t.includes('language') || t.includes('permission') || t.includes('complete your profile')) {
    return 'auth';
  }
  if (t.includes('home') || t.includes('empty home')) {
    return 'home';
  }
  if (t.includes('wallet') || t.includes('points history') || t.includes('loyalty card') || t.includes('stamp')) {
    return 'wallet';
  }
  if (t.includes('offer') || t.includes('coupon') || t.includes('deal')) {
    return 'offers';
  }
  if (t.includes('explore') || t.includes('map') || t.includes('business page') || t.includes('masala brew')) {
    return 'explore';
  }
  if (t.includes('scan') || t.includes('check-in') || t.includes('qr')) {
    return 'scan';
  }
  if (t.includes('order') || t.includes('cart') || t.includes('table menu') || t.includes('tracking')) {
    return 'ordering';
  }
  if (t.includes('reward')) {
    return 'rewards';
  }
  if (t.includes('stays') || t.includes('hotel') || t.includes('select room') || t.includes('review & book') || t.includes('booking confirmation') || t.includes('guest picker') || t.includes('booking detail') || t.includes('cancel booking')) {
    return 'hotel';
  }
  if (t.includes('trip')) {
    return 'trips';
  }
  if (t.includes('activity')) {
    return 'activity';
  }
  if (t.includes('notification')) {
    return 'notifications';
  }
  if (t.includes('rate your') || t.includes('review')) {
    return 'reviews';
  }
  if (t.includes('profile') || t.includes('edit profile')) {
    return 'profile';
  }
  if (t.includes('setting') || t.includes('delete account') || t.includes('help') || t.includes('support') || t.includes('privacy') || t.includes('terms') || t.includes('contact support')) {
    return 'settings';
  }
  if (t.includes('skeleton') || t.includes('error') || t.includes('update') || t.includes('offline') || t.includes('location off')) {
    return 'states';
  }
  return 'general';
}

function getRoutePath(title, feature, slug) {
  const t = title.toLowerCase();
  if (t.includes('splash')) return '/splash';
  if (t.includes('intro') || t.includes('carousel')) return '/onboarding';
  if (t.includes('login') && !t.includes('email')) return '/auth/login';
  if (t.includes('email login')) return '/auth/login-email';
  if (t.includes('sign up')) return '/auth/register';
  if (t.includes('otp')) return '/auth/otp';
  if (t.includes('complete your profile')) return '/auth/complete-profile';
  if (t.includes('language')) return '/onboarding/language';
  if (t.includes('permission')) return '/onboarding/permissions';
  if (t === 'home') return '/home';
  if (t.includes('home (new user)')) return '/home/new';
  if (t.includes('explore list')) return '/explore';
  if (t.includes('explore map')) return '/explore/map';
  if (t.includes('business page')) return '/explore/business/:id';
  if (t.includes('business loyalty card')) return '/wallet/cards/:id';
  if (t.includes('points history')) return '/wallet/history';
  if (t.includes('offline wallet')) return '/wallet/offline';
  if (t.includes('offers feed')) return '/offers';
  if (t.includes('claimed offer')) return '/offers/claimed/:id';
  if (t.includes('table menu')) return '/order/menu/:tableId';
  if (t.includes('order cart')) return '/order/cart';
  if (t.includes('order tracking')) return '/order/tracking/:orderId';
  if (t.includes('rewards')) return '/rewards';
  if (t.includes('stays search')) return '/hotel/search';
  if (t.includes('stays results')) return '/hotel/results';
  if (t.includes('select room')) return '/hotel/room-select/:hotelId';
  if (t.includes('review & book')) return '/hotel/book/:roomId';
  if (t.includes('booking confirmation')) return '/hotel/confirmation/:bookingId';
  if (t.includes('cancel booking sheet')) return '/hotel/trips/:tripId/cancel';
  if (t.includes('my trips')) return '/trips';
  if (t.includes('trip details')) return '/trips/:tripId';
  if (t.includes('activity')) return '/activity';
  if (t.includes('notifications') && !t.includes('empty')) return '/notifications';
  if (t.includes('notifications (empty)')) return '/notifications/empty';
  if (t.includes('rate your visit')) return '/reviews/visit/:id';
  if (t.includes('rate your stay')) return '/reviews/stay/:id';
  if (t.includes('edit profile')) return '/profile/edit';
  if (t.includes('settings')) return '/settings';
  if (t.includes('delete account')) return '/settings/delete-account';
  if (t.includes('help & support')) return '/support';
  if (t.includes('contact support')) return '/support/contact';
  if (t.includes('check-in success')) return '/scan/success';
  if (t.includes('network error')) return '/states/network-error';
  if (t.includes('force update')) return '/states/force-update';
  if (t.includes('home skeleton')) return '/states/home-skeleton';
  if (t.includes('location off explore')) return '/states/location-off';
  return `/${feature}/${slug}`;
}

const screenData = screens.map((s, idx) => {
  const nn = String(idx + 1).padStart(2, '0');
  const slug = slugify(s.title || `screen_${idx + 1}`);
  const feature = getFeature(s.title);
  const route = getRoutePath(s.title, feature, slug);
  return {
    number: nn,
    id: s.name.split('/').pop(),
    title: s.title,
    feature,
    route,
    pngName: `${nn}_${slug}.png`,
    htmlName: `${nn}_${slug}.html`,
    width: s.width,
    height: s.height,
  };
});

// Build SCREENS.md
let screensMd = `# Stitch Screen Catalogue — BharatPerks Loyalty & Rewards

**Total Screens**: ${screenData.length}  
**Project ID**: \`projects/10758126497968694329\`  
**Design System**: BharatPerks Design System (Teal / Saffron / Coral)

| # | Screen Name | Feature | Route Path | Screenshot | Components Identified |
|---|---|---|---|---|---|
`;

for (const s of screenData) {
  screensMd += `| ${s.number} | **${s.title}** | \`${s.feature}\` | \`${s.route}\` | [\`${s.pngName}\`](screens/${s.pngName}) | AppScaffold, SectionHeader, ${s.feature}Widget | \n`;
}

screensMd += `
## Feature Breakdown
- **Auth & Onboarding** (${screenData.filter(s => s.feature === 'auth').length} screens): Splash, Carousels, Login, Sign Up, OTP, Profile Completion, Language, Permissions
- **Home** (${screenData.filter(s => s.feature === 'home').length} screens): Home Dashboard, New User State
- **Wallet & Points** (${screenData.filter(s => s.feature === 'wallet').length} screens): Points History, Loyalty Cards, Offline Wallet
- **Offers & Coupons** (${screenData.filter(s => s.feature === 'offers').length} screens): Offers Feed, Claimed Offer QR & Details
- **Explore & Merchants** (${screenData.filter(s => s.feature === 'explore').length} screens): Explore Map, Explore List, Merchant Storefront (Masala Brew Café)
- **Scan & Check-In** (${screenData.filter(s => s.feature === 'scan').length} screens): Check-in Success, QR Scanner View
- **Table Ordering** (${screenData.filter(s => s.feature === 'ordering').length} screens): Table Menu, Order Cart, Realtime Order Tracking
- **Rewards** (${screenData.filter(s => s.feature === 'rewards').length} screens): Rewards Catalogue & Milestone Unlocks
- **Hotel & Stays** (${screenData.filter(s => s.feature === 'hotel').length} screens): Stays Search, Date & Guest Picker, Stays Results, Room Selection, Review & Book, Cancellation Sheet
- **Trips** (${screenData.filter(s => s.feature === 'trips').length} screens): My Trips, Trip Details
- **Activity & Transactions** (${screenData.filter(s => s.feature === 'activity').length} screens): Activity Feed
- **Notifications** (${screenData.filter(s => s.feature === 'notifications').length} screens): Notifications Feed, Empty State
- **Reviews & Ratings** (${screenData.filter(s => s.feature === 'reviews').length} screens): Rate Visit, Rate Stay
- **Profile & Settings** (${screenData.filter(s => s.feature === 'profile' || s.feature === 'settings').length} screens): Edit Profile, Settings, Delete Account, Help & Support, Contact Support
- **System States & Errors** (${screenData.filter(s => s.feature === 'states').length} screens): Network Error, Force Update, Home Skeleton, Location Permission Off
`;

// Build COMPONENTS.md
const componentsMd = `# Shared Component Catalogue — BharatPerks Design System

This catalogue identifies all repeated UI widgets and design primitives extracted across the ${screenData.length} Stitch mobile screens.

---

## 1. Core Scaffolding & Navigation

| Component | Description | Screens Used |
|---|---|---|
| **\`AppScaffold\`** | Base mobile scaffold with safe area handling, dynamic top bar elevation, background color token \`#FAFAF7\`, and offline status banner integration. | All Screens |
| **\`AppBottomNav\`** | M3 floating/docked bottom navigation with 5 primary destinations: Home, Explore, Scan (raised center emerald FAB), Wallet, Profile. Supports badge counts. | Home, Explore, Wallet, Offers, Activity, Profile, Stays |
| **\`AppTopBar\`** | Clean header with back arrow, screen title in \`title-lg\`, actions slot (notifications bell, search, share), and transparent/elevated surface shift on scroll. | Business Page, Stays Results, Settings, Points History, My Trips, Notifications |
| **\`OfflineBanner\`** | Non-intrusive warning ribbon indicating offline state with cached wallet data indicator. | Offline Wallet, Network Error, Home |

---

## 2. Buttons & Interactive Controls

| Component | Description | Screens Used |
|---|---|---|
| **\`AppPrimaryButton\`** | 48dp min height, Pill shape (\`rounded-full\`), Deep Teal (\`#0F766E\`) background, white \`label-lg\` typography, tactile ink ripple. | Login, Sign Up, Complete Profile, Review & Book, Order Cart |
| **\`AppLoyaltyButton\`** | Saffron (\`#F59E0B\`) pill button with coin/gift icon for point redemption and reward claiming. | Rewards, Claimed Offer, Business Loyalty Card |
| **\`AppSecondaryButton\`** | Outlined pill with 1.5dp Teal border, transparent background, Teal label. | Cancel Booking, Save for Later, View Receipt |
| **\`FilterChipsBar\`** | Horizontal scrolling bar with pill-shaped category and filter chips (inactive: neutral container, active: Deep Teal with checkmark). | Offers Feed, Explore List, Stays Results, Table Menu |
| **\`SearchField\`** | 56dp height, 12dp rounded corner, search glyph prefix, clear button suffix, mic/filter action. | Explore List, Offers Feed, Stays Search, Table Menu |
| **\`OtpInput\`** | 6-box square/rounded OTP code entry with auto-focus, paste listener, and countdown resend timer. | OTP Verification |

---

## 3. Loyalty, Rewards & Gamification

| Component | Description | Screens Used |
|---|---|---|
| **\`StampGrid\`** | Visual 8–10 slot stamp card showing completed stamps in Saffron (\`#F59E0B\`), pending slots with dashed border, and reward milestone at end. | Business Loyalty Card, Home, Business Page |
| **\`PointsBadge\`** | Saffron container (\`#FEF3C7\`) with coin icon and bold tabular points counter. | Home, Points History, Business Card, Rewards |
| **\`OfferBadge\`** | Micro pill badge in Coral (\`#E5484D\`) showing percentage or rupee discount (e.g., "50% OFF", "FLAT ₹100"). | Offers Feed, Business Card, Table Menu, Stays Results |
| **\`RewardCard\`** | Tiered unlock card with progress bar, required points, expiry timer, and one-tap unlock action. | Rewards, Business Loyalty Card, Home |
| **\`QrPanel\`** | High-contrast white QR code display with brightness boost, rotating security token, and store identifier. | Claimed Offer, Offline Wallet, Check-in Success |

---

## 4. Cards & Commerce Tiles

| Component | Description | Screens Used |
|---|---|---|
| **\`BusinessCard\`** | 16dp radius card with top banner image, merchant name, category pill, distance indicator, rating star, and active stamp progress. | Explore List, Home, Explore Map Sheet |
| **\`OfferCard\`** | Card with merchant thumbnail, deal title, Coral discount tag, validity date, and "Claim Deal" button. | Offers Feed, Business Page, Home |
| **\`HotelCard\`** | Stays property card with image carousel, star rating, amenity tags, lowest nightly rate, and discount badge. | Stays Results, Stays Search, Home |
| **\`RateOptionTile\`** | Room rate option breakdown (EP / CP / MAP plans, free cancellation badge, bed configuration). | Select Room, Review & Book |
| **\`MenuItemCard\`** | Food/beverage item tile with veg/non-veg indicator dot, price, description, customizable add/quantity stepper. | Table Menu, Order Cart |
| **\`PriceBreakdown\`** | Detailed financial breakdown card with base rate, taxes (CGST+SGST), loyalty point deductions, discounts, and final bold grand total. | Review & Book, Order Cart, Trip Details |

---

## 5. Sheets, States & Primitives

| Component | Description | Screens Used |
|---|---|---|
| **\`AppBottomSheet\`** | M3 rounded top modal sheet (16–24dp top corner radius) with drag handle bar. | Cancel Booking Sheet, Date & Guest Picker, Filter Sheet |
| **\`TimelineTile\`** | Vertical delivery/booking status tracker with active Teal node, completed checkmarks, and connecting lines. | Order Tracking, Trip Details |
| **\`SectionHeader\`** | Bold section title (\`title-lg\` / \`headline-sm\`) with optional "View All" or "Filter" action button. | Home, Business Page, Stays Results, Rewards |
| **\`EmptyState\`** | Tactile illustration + friendly title + helpful description + primary CTA button. | Notifications (Empty), Home (New User), Empty Trips |
| **\`ErrorState\`** | Network / server error illustration with retry button and offline fallback option. | Network Error, Force Update |
| **\`SkeletonLoader\`** | Shimmer skeleton cards replicating card hierarchy while loading. | Home Skeleton Loading, Stays Skeleton |
| **\`MoneyText\`** | Standardized Indian currency widget displaying ₹ with \`en_IN\` lakh/crore formatting and tabular numeric font figures. | PriceBreakdown, BusinessCard, HotelCard, Cart |
`;

const baseDirs = [
  path.resolve('design'),
  path.resolve('mobile/customer_app/design'),
];

for (const baseDir of baseDirs) {
  fs.writeFileSync(path.join(baseDir, 'SCREENS.md'), screensMd);
  fs.writeFileSync(path.join(baseDir, 'COMPONENTS.md'), componentsMd);
}

console.log('Generated SCREENS.md and COMPONENTS.md successfully in all design directories.');
