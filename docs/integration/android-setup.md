# Android Applications Setup & Verification Guide

## 1. App Identification Audit & Verification

| Dimension | App 1: Customer Mobile App | App 2: Merchant Mobile App |
|---|---|---|
| **Repository Path** | `mobile/customer_app/` | **Not Found in Repository** (Documented Gap) |
| **Application ID** | `com.example.scanloyal_customer` | N/A |
| **Framework** | **Flutter 3.47+** (Riverpod + GoRouter + Dio + Drift) | N/A (Responsive Web PWA handles merchant POS) |
| **Build Configuration** | `android/app/build.gradle.kts` (compileSdk 34, JVM 17) | N/A |
| **Target Roles** | End-User Customer (`CUSTOMER`) | Merchant / Cashier / Manager |
| **Status** | **VERIFIED & BUILT** (142 unit & widget tests passing) | **BLOCKED_EXTERNAL** (Source absent from workspace) |

> [!IMPORTANT]
> **Source Repository Reality Check:**
> The workspace contains exactly **one** native mobile app located at `mobile/customer_app`. No secondary Flutter/React Native source tree or distinct merchant build flavor exists in the repository. Merchant operations (POS Counter, Kitchen Display System, Floor Plan, Front Desk Hotel PMS) are fully realized and tested via the responsive React 18 Web Frontend (`frontend/`).

---

## 2. Setting Up & Running App 1 (Customer App)

### Prerequisites
- Flutter SDK (>= 3.47.6 installed)
- Android SDK with Platform 34
- Connected Android Device or Emulator (e.g., Device `15918989160009W` detected via ADB)

### Host Networking Setup
When running against the local NestJS API (`apps/api` on port 4000):
- **Android Emulator**: Set API base URL to `http://10.0.2.2:4000/api/v1`.
- **Physical USB Device**: Run ADB reverse proxy to bridge the port directly:
  ```bash
  adb reverse tcp:4000 tcp:4000
  ```
  Then connect the app to `http://localhost:4000/api/v1`.

### Build & Test Commands
```bash
# 1. Run widget and integration tests
cd mobile/customer_app
flutter test

# 2. Run in development flavor
flutter run --flavor dev -t lib/main_dev.dart --dart-define=ALLOW_FAKE_REPOSITORIES=true

# 3. Build debug APK
flutter build apk --debug
```
The resulting debug APK is generated at:
`mobile/customer_app/build/app/outputs/flutter-apk/app-debug.apk`
