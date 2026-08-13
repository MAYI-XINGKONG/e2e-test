@echo off
chcp 65001 >nul
title 查看测试报告
echo.
echo ========================================
echo   正在打开测试报告...
echo ========================================
echo.
cd /d "%~dp0\.."
call npx playwright show-report
