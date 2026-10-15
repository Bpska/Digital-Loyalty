# Shared Component Catalogue — BharatPerks Design System

This catalogue identifies all repeated UI widgets and design primitives extracted across the 63 Stitch mobile screens.

---

## 1. Core Scaffolding & Navigation

| Component | Description | Screens Used |
|---|---|---|
| **`AppScaffold`** | Base mobile scaffold with safe area handling, dynamic top bar elevation, background color token `#FAFAF7`, and offline status banner integration. | All Screens |
| **`AppBottomNav`** | M3 floating/docked bottom navigation with 5 primary destinations: Home, Explore, Scan (raised center emerald FAB), Wallet, Profile. Supports badge counts. | Home, Explore, Wallet, Offers, Activity, Profile, Stays |
| **`AppTopBar`** | Clean header with back arrow, screen title in `title-lg`, actions slot (notifications bell, search, share), and transparent/elevated surface shift on scroll. | Business Page, Stays Results, Settings, Points History, My Trips, Notifications |
| **`OfflineBanner`** | Non-intrusive warning ribbon indicating offline state with cached wallet data indicator. | Offline Wallet, Network Error, Home |

---

## 2. Buttons & Interactive Controls

| Component | Description | Screens Used |
|---|---|---|
| **`AppPrimaryButton`** | 48dp min height, Pill shape (`rounded-full`), Deep Teal (`#0F766E`) background, white `label-lg` typography, tactile ink ripple. | Login, Sign Up, Complete Profile, Review & Book, Order Cart |
| **`AppLoyaltyButton`** | Saffron (`#F59E0B`) pill button with coin/gift icon for point redemption and reward claiming. | Rewards, Claimed Offer, Business Loyalty Card |
| **`AppSecondaryButton`** | Outlined pill with 1.5dp Teal border, transparent background, Teal label. | Cancel Booking, Save for Later, View Receipt |
| **`FilterChipsBar`** | Horizontal scrolling bar with pill-shaped category and filter chips (inactive: neutral container, active: Deep Teal with checkmark). | Offers Feed, Explore List, Stays Results, Table Menu |
| **`SearchField`** | 56dp height, 12dp rounded corner, search glyph prefix, clear button suffix, mic/filter action. | Explore List, Offers Feed, Stays Search, Table Menu |
| **`OtpInput`** | 6-box square/rounded OTP code entry with auto-focus, paste listener, and countdown resend timer. | OTP Verification |

---

## 3. Loyalty, Rewards & Gamification

| Component | Description | Screens Used |
|---|---|---|
| **`StampGrid`** | Visual 8–10 slot stamp card showing completed stamps in Saffron (`#F59E0B`), pending slots with dashed border, and reward milestone at end. | Business Loyalty Card, Home, Business Page |
| **`PointsBadge`** | Saffron container (`#FEF3C7`) with coin icon and bold tabular points counter. | Home, Points History, Business Card, Rewards |
| **`OfferBadge`** | Micro pill badge in Coral (`#E5484D`) showing percentage or rupee discount (e.g., "50% OFF", "FLAT ₹100"). | Offers Feed, Business Card, Table Menu, Stays Results |
| **`RewardCard`** | Tiered unlock card with progress bar, required points, expiry timer, and one-tap unlock action. | Rewards, Business Loyalty Card, Home |
| **`QrPanel`** | High-contrast white QR code display with brightness boost, rotating security token, and store identifier. | Claimed Offer, Offline Wallet, Check-in Success |

---

## 4. Cards & Commerce Tiles

| Component | Description | Screens Used |
|---|---|---|
| **`BusinessCard`** | 16dp radius card with top banner image, merchant name, category pill, distance indicator, rating star, and active stamp progress. | Explore List, Home, Explore Map Sheet |
| **`OfferCard`** | Card with merchant thumbnail, deal title, Coral discount tag, validity date, and "Claim Deal" button. | Offers Feed, Business Page, Home |
| **`HotelCard`** | Stays property card with image carousel, star rating, amenity tags, lowest nightly rate, and discount badge. | Stays Results, Stays Search, Home |
| **`RateOptionTile`** | Room rate option breakdown (EP / CP / MAP plans, free cancellation badge, bed configuration). | Select Room, Review & Book |
| **`MenuItemCard`** | Food/beverage item tile with veg/non-veg indicator dot, price, description, customizable add/quantity stepper. | Table Menu, Order Cart |
| **`PriceBreakdown`** | Detailed financial breakdown card with base rate, taxes (CGST+SGST), loyalty point deductions, discounts, and final bold grand total. | Review & Book, Order Cart, Trip Details |

---

## 5. Sheets, States & Primitives

| Component | Description | Screens Used |
|---|---|---|
| **`AppBottomSheet`** | M3 rounded top modal sheet (16–24dp top corner radius) with drag handle bar. | Cancel Booking Sheet, Date & Guest Picker, Filter Sheet |
| **`TimelineTile`** | Vertical delivery/booking status tracker with active Teal node, completed checkmarks, and connecting lines. | Order Tracking, Trip Details |
| **`SectionHeader`** | Bold section title (`title-lg` / `headline-sm`) with optional "View All" or "Filter" action button. | Home, Business Page, Stays Results, Rewards |
| **`EmptyState`** | Tactile illustration + friendly title + helpful description + primary CTA button. | Notifications (Empty), Home (New User), Empty Trips |
| **`ErrorState`** | Network / server error illustration with retry button and offline fallback option. | Network Error, Force Update |
| **`SkeletonLoader`** | Shimmer skeleton cards replicating card hierarchy while loading. | Home Skeleton Loading, Stays Skeleton |
| **`MoneyText`** | Standardized Indian currency widget displaying ₹ with `en_IN` lakh/crore formatting and tabular numeric font figures. | PriceBreakdown, BusinessCard, HotelCard, Cart |
