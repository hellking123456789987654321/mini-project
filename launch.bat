@echo off
title FlashForge - Flash Card Generator
echo.
echo  ========================================
echo    FlashForge - Flash Card Generator
echo  ========================================
echo.
echo  Starting server...
echo  Opening in your default browser...
echo.
start "" "http://localhost:8080/index.html"
npx -y http-server . -p 8080 -c-1
pause
