@echo off
title HeyLane Super Admin Platform Runner
cls
echo ====================================================
echo       HeyLane Super Admin Control Platform
echo ====================================================
echo.
echo Launching Super Admin on http://localhost:5174...
echo.

npm --prefix super-admin run dev

pause

