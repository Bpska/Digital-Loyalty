@echo off
REM HeyLane Customer App - Dev Run Script
REM Google Maps key is injected via --dart-define (never committed in source)
flutter run --dart-define=GOOGLE_MAPS_KEY=AIzaSyDfnL1CgAGiAp7b2GFxcDYTYn9sW8PV410 --dart-define=LAN_API_BASE_URL=http://10.91.11.89:4000/api/v1 %*


flutter run --dart-define=LAN_API_BASE_URL=http://<new-ip>:4000/api/v1 --dart-define=GOOGLE_MAPS_KEY=AIzaSyDfnL1CgAGiAp7b2GFxcDYTYn9sW8PV410