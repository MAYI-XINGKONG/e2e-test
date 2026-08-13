@echo off
chcp 65001 >nul
title Chrome 浏览器运行全部测试
echo.
echo ========================================
echo   Chrome 浏览器 - 运行全部测试
echo ========================================
echo.
cd /d "%~dp0\.."
call npx playwright test --project=chromium --headed
echo.
echo 测试完成！正在打开报告...
call npx playwright show-report
pause
