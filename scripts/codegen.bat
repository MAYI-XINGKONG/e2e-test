@echo off
setlocal enabledelayedexpansion
REM ============================================================
REM Playwright Codegen 录制启动脚本 (Windows)
REM 用法:
REM   scripts\codegen.bat                      # 录制首页
REM   scripts\codegen.bat /system/user         # 录制指定页面
REM   scripts\codegen.bat /login --no-auth     # 不使用登录缓存
REM   scripts\codegen.bat --output my-test     # 指定输出文件名
REM ============================================================

cd /d "%~dp0\.."

set BASE_URL=http://localhost:80
set AUTH_FILE=playwright/.auth/admin.json
set TARGET_PATH=/
set USE_AUTH=true
set OUTPUT_NAME=

REM 解析参数
:parse_args
if "%~1"=="" goto :start_codegen
if "%~1"=="--no-auth" (
    set USE_AUTH=false
    shift
    goto :parse_args
)
if "%~1"=="--output" (
    set OUTPUT_NAME=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="-o" (
    set OUTPUT_NAME=%~2
    shift
    shift
    goto :parse_args
)
if "%~1"=="--help" goto :show_help
if "%~1"=="-h" goto :show_help
set TARGET_PATH=%~1
shift
goto :parse_args

:show_help
echo 用法: scripts\codegen.bat [页面路径] [选项]
echo.
echo 页面路径:
echo   /login              登录页
echo   /system/user        用户管理
echo   /system/dept        部门管理
echo   /system/role        角色管理
echo   /demo/tree          树形演示
echo   /demo/demo          示例页面
echo   /system/oss         文件管理
echo.
echo 选项:
echo   --no-auth           不使用登录缓存
echo   --output, -o NAME   输出文件名
echo   --help, -h          显示帮助
goto :eof

:start_codegen
set TARGET_URL=%BASE_URL%%TARGET_PATH%

echo [Codegen] 目标 URL: %TARGET_URL%

set CODEGEN_ARGS=%TARGET_URL% --target=typescript

if "%USE_AUTH%"=="true" (
    if exist "%AUTH_FILE%" (
        set CODEGEN_ARGS=!CODEGEN_ARGS! --load-storage=%AUTH_FILE%
        echo [Codegen] 使用登录缓存: %AUTH_FILE%
    ) else (
        echo [Codegen] 缓存文件不存在，录制未登录状态
    )
) else (
    echo [Codegen] 不使用登录缓存
)

if not "%OUTPUT_NAME%"=="" (
    set CODEGEN_ARGS=!CODEGEN_ARGS! --output=tests/%OUTPUT_NAME%.spec.ts
    echo [Codegen] 输出文件: tests/%OUTPUT_NAME%.spec.ts
)

echo.
echo ============================================
echo   录制提示:
echo   1. 在浏览器中操作，代码自动生成
echo   2. 完成后关闭浏览器或按 Ctrl+C
echo   3. 生成的代码需手动整理为 POM 模式
echo ============================================
echo.

call npx playwright codegen %CODEGEN_ARGS%
