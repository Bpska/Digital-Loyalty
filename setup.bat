@echo off
title HeyLane ERP Platform - Initial Setup
cls
echo ====================================================
echo       HeyLane ERP Platform System Setup
echo ====================================================
echo.
echo 1. Initializing environment (.env) files...
if not exist "apps\api\.env" copy "apps\api\.env.example" "apps\api\.env"
if not exist "frontend\.env" copy "frontend\.env.example" "frontend\.env"
if not exist "super-admin\.env" copy "super-admin\.env.example" "super-admin\.env"
if not exist ".env" copy ".env.example" ".env"

echo.
echo 2. Installing root and backend workspace dependencies...
call npm install

echo.
echo 3. Installing web frontend dependencies...
call npm --prefix frontend install

echo.
echo 4. Installing super-admin dependencies...
call npm --prefix super-admin install

echo.
echo 5. Generating Prisma Client for backend...
call npm run prisma:generate

echo.
echo 6. Installing mobile app dependencies...
cd mobile\customer_app
call flutter pub get

echo.
echo 7. Generating Freezed and Riverpod code for mobile app...
call dart run build_runner build
cd ..\..

echo.
echo ====================================================
echo   Setup completed successfully!
echo   Run "run.bat" to start Backend and Frontend.
echo ====================================================
echo.
pause

