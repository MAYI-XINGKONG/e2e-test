@echo off
REM ============================================================
REM RuoYi-Vue-Plus E2E 测试一键启动脚本 (Windows)
REM 用法: scripts\run-e2e.bat [browser] [headed]
REM 示例: scripts\run-e2e.bat chromium true
REM ============================================================

setlocal enabledelayedexpansion

set BROWSER=%~1
set HEADED=%~2
if "%BROWSER%"=="" set BROWSER=all
if "%HEADED%"=="" set HEADED=false

echo [E2E] 检查依赖...
cd /d "%~dp0\.."

if not exist node_modules (
    echo [E2E] 安装项目依赖...
    call npm install
)

if not exist playwright (
    echo [E2E] 安装浏览器...
    call npx playwright install --with-deps
)

echo [E2E] 开始运行 E2E 测试...
echo [E2E] 浏览器: %BROWSER%

set HEADED_FLAG=
if "%HEADED%"=="true" set HEADED_FLAG=--headed

if "%BROWSER%"=="all" (
    echo [E2E] 运行全部浏览器测试 (三浏览器并行^)...
    call npx playwright test %HEADED_FLAG%
) else (
    echo [E2E] 运行 %BROWSER% 测试...
    call npx playwright test --project=%BROWSER% %HEADED_FLAG%
)

if %errorlevel% equ 0 (
    echo [E2E] 测试通过！
) else (
    echo [E2E] 存在失败用例，请查看报告
)

echo [E2E] 打开测试报告: npx playwright show-report
echo [E2E] 完成！
exit /b %errorlevel%
