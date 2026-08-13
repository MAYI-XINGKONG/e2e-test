@echo off
chcp 65001 >nul
title 一键运行全部测试（有浏览器窗口）
echo.
echo ========================================
echo   一键运行全部测试（有浏览器窗口）
echo ========================================
echo.
echo   即将打开浏览器运行全部测试用例
echo   请观察浏览器中的自动化操作过程
echo.
cd /d "%~dp0\.."
call npx playwright test --headed
echo.
echo ========================================
echo   测试完成！
echo ========================================
echo.
echo   正在打开测试报告...
call npx playwright show-report
pause
