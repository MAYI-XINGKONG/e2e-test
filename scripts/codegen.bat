@echo off
REM Playwright Codegen Launcher (Windows)
REM Usage:
REM   scripts\codegen.bat                      # record homepage
REM   scripts\codegen.bat /system/user         # record specific page
REM   scripts\codegen.bat /login --no-auth     # record login (no auth cache)
REM   scripts\codegen.bat --output my-test     # specify output filename

cd /d "%~dp0\.."

set "BASE_URL=http://localhost:80"
set "AUTH_FILE=playwright\.auth\admin.json"
set "TARGET_PATH=/"
set "USE_AUTH=true"
set "OUTPUT_NAME="

:parse_args
if "%~1"=="" goto :build_cmd
if "%~1"=="--no-auth" set "USE_AUTH=false"& shift& goto :parse_args
if "%~1"=="--output" set "OUTPUT_NAME=%~2"& shift& shift& goto :parse_args
if "%~1"=="-o" set "OUTPUT_NAME=%~2"& shift& shift& goto :parse_args
if "%~1"=="--help" goto :show_help
if "%~1"=="-h" goto :show_help
set "TARGET_PATH=%~1"
shift
goto :parse_args

:show_help
echo Usage: scripts\codegen.bat [page-path] [options]
echo.
echo Page paths:
echo   /login              Login page
echo   /system/user        User management
echo   /system/dept        Department management
echo   /system/role        Role management
echo   /demo/tree          Tree demo
echo   /demo/demo          Demo page
echo   /system/oss         File management
echo.
echo Options:
echo   --no-auth           No login cache
echo   --output, -o NAME   Output filename
echo   --help, -h          Show help
goto :eof

:build_cmd
set "TARGET_URL=%BASE_URL%%TARGET_PATH%"
set "CMD=npx playwright codegen %TARGET_URL% --target=typescript"

if "%USE_AUTH%"=="false" goto :skip_auth
if not exist "%AUTH_FILE%" goto :skip_auth
set "CMD=%CMD% --load-storage=%AUTH_FILE%"
echo [Codegen] Auth cache: %AUTH_FILE%
goto :check_output

:skip_auth
echo [Codegen] No auth cache

:check_output
if "%OUTPUT_NAME%"=="" goto :run
set "CMD=%CMD% --output=tests/%OUTPUT_NAME%.spec.ts"
echo [Codegen] Output: tests/%OUTPUT_NAME%.spec.ts

:run
echo [Codegen] Target URL: %TARGET_URL%
echo [Codegen] Browser: Chromium
echo [Codegen] Waiting for browser...
echo.
echo ============================================
echo   Tips:
echo   1. Actions in browser generate code
echo   2. Close browser or Ctrl+C to stop
echo   3. Refactor output to POM pattern
echo ============================================
echo.

%CMD%
