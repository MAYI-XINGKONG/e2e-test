@echo off
chcp 65001 >nul
title Playwright UI 可视化测试
echo.
echo ========================================
echo   Playwright UI 可视化测试平台
echo ========================================
echo.
echo   正在启动 Playwright Test UI...
echo   启动后可在界面中选择用例运行
echo.
cd /d "%~dp0\.."
call npx playwright test --ui
pause
