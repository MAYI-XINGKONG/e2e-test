#!/usr/bin/env bash
# ============================================================
# Playwright Codegen 录制启动脚本
# 用法:
#   bash scripts/codegen.sh                     # 录制首页 (使用登录缓存)
#   bash scripts/codegen.sh /system/user        # 录制指定页面
#   bash scripts/codegen.sh /login --no-auth    # 录制登录页 (不使用缓存)
#   bash scripts/codegen.sh --output my-test    # 指定输出文件名
# ============================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

# 加载环境变量 (兼容 Windows CRLF 换行)
if [ -f .env ]; then
  while IFS='=' read -r key value; do
    key="$(echo "$key" | tr -d '[:space:]')"
    value="$(echo "$value" | tr -d '[:space:]')"
    [[ -z "$key" || "$key" == \#* ]] && continue
    export "$key=$value"
  done < .env
fi

BASE_URL="${BASE_URL:-http://localhost:80}"
AUTH_FILE="playwright/.auth/admin.json"
TARGET_PATH="/"
OUTPUT_NAME=""
USE_AUTH=true

# 解析参数
while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-auth)
      USE_AUTH=false
      shift
      ;;
    --output|-o)
      OUTPUT_NAME="$2"
      shift 2
      ;;
    --help|-h)
      echo "用法: bash scripts/codegen.sh [页面路径] [选项]"
      echo ""
      echo "页面路径:"
      echo "  /login              登录页"
      echo "  /system/user        用户管理"
      echo "  /system/dept        部门管理"
      echo "  /system/role        角色管理"
      echo "  /system/menu        菜单管理"
      echo "  /demo/tree          树形演示"
      echo "  /demo/demo          示例页面"
      echo "  /system/oss         文件管理"
      echo "  /monitor/operlog    操作日志"
      echo ""
      echo "选项:"
      echo "  --no-auth           不使用登录缓存 (用于录制登录流程)"
      echo "  --output, -o NAME   输出文件名 (不含扩展名)"
      echo "  --help, -h          显示帮助"
      echo ""
      echo "示例:"
      echo "  bash scripts/codegen.sh /system/user"
      echo "  bash scripts/codegen.sh /login --no-auth -o login-flow"
      exit 0
      ;;
    -*)
      echo "未知选项: $1 (使用 --h 查看帮助)"
      exit 1
      ;;
    *)
      TARGET_PATH="$1"
      shift
      ;;
  esac
done

# 构建目标 URL
TARGET_URL="${BASE_URL}${TARGET_PATH}"

# 构建 codegen 命令 (字符串拼接，兼容 Windows Git Bash)
CMD="npx playwright codegen $TARGET_URL --target=typescript"

# 添加 storageState (已登录状态)
if [ "$USE_AUTH" = true ] && [ -f "$AUTH_FILE" ]; then
  CMD="$CMD --load-storage=$AUTH_FILE"
  echo "[Codegen] 使用登录缓存: $AUTH_FILE"
else
  echo "[Codegen] 无登录缓存，将录制未登录状态"
fi

# 输出文件
if [ -n "$OUTPUT_NAME" ]; then
  OUTPUT_FILE="tests/${OUTPUT_NAME}.spec.ts"
  CMD="$CMD --output=$OUTPUT_FILE"
  echo "[Codegen] 输出文件: $OUTPUT_FILE"
fi

echo "[Codegen] 目标 URL: $TARGET_URL"
echo "[Codegen] 浏览器: Chromium"
echo "[Codegen] 等待浏览器打开..."
echo ""
echo "============================================"
echo "  录制提示:"
echo "  1. 在浏览器中操作，代码会自动生成"
echo "  2. 完成后关闭浏览器或按 Ctrl+C"
echo "  3. 生成的代码需手动整理为 POM 模式"
echo "============================================"
echo ""

# 启动 codegen
eval $CMD
