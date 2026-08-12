#!/usr/bin/env bash
# ============================================================
# RuoYi-Vue-Plus E2E 测试一键启动脚本
# 用法: bash scripts/run-e2e.sh [browser] [headed]
# 示例: bash scripts/run-e2e.sh chromium true
# ============================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ROOT_DIR="$(dirname "$PROJECT_DIR")"

BROWSER="${1:-all}"    # chromium | firefox | webkit | all
HEADED="${2:-false}"   # true | false

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[E2E]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
err() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# ==================== 检查依赖 ====================
log "检查依赖..."

if ! command -v node &>/dev/null; then
  err "未找到 Node.js，请先安装 Node.js >= 20"
  exit 1
fi

if ! command -v npx &>/dev/null; then
  err "未找到 npx"
  exit 1
fi

cd "$PROJECT_DIR"

if [ ! -d "node_modules" ]; then
  log "安装项目依赖..."
  npm install
fi

if [ ! -d "playwright" ]; then
  log "安装浏览器..."
  npx playwright install --with-deps
fi

# ==================== 检查服务 ====================
log "检查前端服务 (localhost:80)..."
if ! curl -sf http://localhost:80 &>/dev/null; then
  warn "前端服务未启动，请先在 plus-ui 目录运行: pnpm dev"
  warn "或者 playwright.config.ts 中的 webServer 会自动拉起"
fi

log "检查后端服务 (localhost:8080)..."
if ! curl -sf http://localhost:8080/auth/code &>/dev/null; then
  warn "后端服务未启动，请先启动 RuoYi-Vue-Plus 后端"
fi

# ==================== 运行测试 ====================
log "开始运行 E2E 测试..."
log "浏览器: $BROWSER"
log "模式: $([ "$HEADED" = "true" ] && echo '有头' || echo '无头')"

HEADED_FLAG=""
if [ "$HEADED" = "true" ]; then
  HEADED_FLAG="--headed"
fi

case "$BROWSER" in
  chromium|firefox|webkit)
    log "运行 $BROWSER 测试..."
    npx playwright test --project=$BROWSER $HEADED_FLAG
    ;;
  all)
    log "运行全部浏览器测试 (三浏览器并行)..."
    npx playwright test $HEADED_FLAG
    ;;
  *)
    err "未知浏览器: $BROWSER (可选: chromium, firefox, webkit, all)"
    exit 1
    ;;
esac

# ==================== 报告 ====================
EXIT_CODE=$?
if [ $EXIT_CODE -eq 0 ]; then
  log "测试通过！"
else
  warn "存在失败用例，请查看报告"
fi

log "打开测试报告: npx playwright show-report"
log "完成！"
exit $EXIT_CODE
