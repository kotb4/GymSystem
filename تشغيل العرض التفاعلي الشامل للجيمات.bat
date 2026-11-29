@echo off
chcp 65001 >nul
title GymGate - العرض التفاعلي التجاري الشامل
echo =======================================================
echo    🏆 GymGate Master Commercial Showcase (Live Demo)
echo =======================================================
echo.
echo جاري بدء تشغيل العرض التفاعلي الحي أمامك على الشاشة...
echo.
cd /d "%~dp0"
node scripts/run-live-showcase.mjs
pause
