# RuoYi-Vue-Plus E2E 自动化测试

基于 **Playwright Test + TypeScript** 的完整 E2E 自动化测试项目，适用于 [RuoYi-Vue-Plus](https://gitee.com/JavaLionLi/plus-ui) 后台管理系统。

## 特性

- **Element Plus 组件深度适配** — 封装 el-input / el-select / el-table / el-dialog / el-tree / el-date-picker / el-upload 等
- **POM 分层架构** — Page Object Model 模式，页面与用例分离
- **全局登录缓存** — storageState 机制，一次登录全测试复用，免重复登录
- **三浏览器并行** — Chromium + Firefox + WebKit 同时执行
- **自动拉起服务** — playwright.config.ts 配置 webServer，自动启动前后端
- **失败录屏 Trace** — 首次重试时录制 trace + video + screenshot
- **Jenkins CI/CD** — 完整的 Jenkinsfile 流水线，三浏览器并行 + 报告归档
- **Codegen 录制** — 快捷脚本启动录制，自动生成 TypeScript 代码骨架

## 目录结构

```
e2e-test/
├── playwright.config.ts     # Playwright 核心配置
├── package.json             # 项目依赖
├── tsconfig.json            # TypeScript 配置
├── .env                     # 环境变量
├── .gitignore
├── Jenkinsfile               # Jenkins Pipeline 配置
│
├── fixtures/
│   └── test.ts              # 扩展 test fixture (注入 ElementHelper)
│
├── helpers/
│   ├── auth.ts              # 全局登录工具 (API 登录 + 页面登录)
│   ├── element-helper.ts    # Element Plus 组件通用操作封装
│   └── index.ts
│
├── pages/                   # POM 页面对象
│   ├── login.page.ts        # 登录页
│   ├── layout.page.ts       # 公共布局 (侧边栏/顶部导航)
│   ├── user-manage.page.ts  # 用户管理页
│   ├── tree-demo.page.ts    # 树形演示页
│   ├── datepicker.page.ts   # 日期选择器页
│   ├── file-upload.page.ts  # 文件上传页
│   └── index.ts
│
├── tests/                   # 测试用例
│   ├── global.setup.ts      # 全局 setup (登录缓存)
│   ├── global.teardown.ts   # 全局 teardown (清理)
│   ├── login.spec.ts        # 登录功能用例
│   ├── user-management.spec.ts  # 用户管理用例
│   ├── tree.spec.ts         # 树形结构用例
│   ├── datepicker.spec.ts   # 日期选择器用例
│   └── file-upload.spec.ts  # 文件上传用例
│
├── test-data/               # 测试数据
│   ├── test-data.json       # 测试数据集
│   ├── sample-upload.txt    # 上传测试文件
│   └── sample-image.png     # 上传测试图片 (自动生成)
│
├── scripts/                 # 辅助脚本
│   ├── run-e2e.sh           # Linux/Mac 启动脚本
│   ├── run-e2e.bat          # Windows 启动脚本
│   ├── codegen.sh           # Linux/Mac 录制脚本
│   └── codegen.bat          # Windows 录制脚本
│
└── playwright/              # Playwright 运行时目录 (gitignore)
    └── .auth/               # 登录缓存
```

## 快速开始

### 1. 安装依赖

```bash
cd e2e-test
npm install
npx playwright install --with-deps
```

### 2. 配置环境

编辑 `.env` 文件:

```env
BASE_URL=http://localhost:80          # 前端地址
API_BASE_URL=http://localhost:8080    # 后端API地址
ADMIN_USERNAME=admin                   # 测试账号
ADMIN_PASSWORD=admin123               # 测试密码
CAPTCHA_ENABLED=false                 # 验证码开关
```

> **重要**: 需要先在后端关闭验证码功能，或确保 `captchaEnabled=false`。

### 3. 启动前后端服务

```bash
# 终端 1: 启动前端
cd plus-ui
pnpm install && pnpm dev

# 终端 2: 启动后端
cd RuoYi-Vue-Plus
mvn spring-boot:run -pl ruoyi-admin
```

或者直接运行测试，`playwright.config.ts` 中的 `webServer` 会自动尝试拉起服务。

### 4. 运行测试

```bash
# 全部测试 (三浏览器并行)
npx playwright test

# 单浏览器
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit

# 有头模式
npx playwright test --headed

# 调试模式
npx playwright test --debug

# 单个用例文件
npx playwright test tests/login.spec.ts

# UI 模式
npx playwright test --ui
```

或使用脚本:

```bash
# Linux/Mac
bash scripts/run-e2e.sh              # 全部浏览器
bash scripts/run-e2e.sh chromium true  # Chromium 有头模式

# Windows
scripts\run-e2e.bat
scripts\run-e2e.bat chromium true
```

### 5. 查看报告

```bash
npx playwright show-report
```

## 测试用例覆盖

| 用例文件 | 模块 | 覆盖场景 |
|---------|------|---------|
| `login.spec.ts` | 登录 | 页面加载、表单校验、错误密码、成功登录、token 存储 |
| `user-management.spec.ts` | 用户管理 | 搜索、重置、新增、部门树、状态切换、日期范围、分页 |
| `tree.spec.ts` | 树形结构 | 树形表格、展开折叠、新增节点、el-tree-select |
| `datepicker.spec.ts` | 日期选择 | 日期面板、范围选择、快捷选项、格式校验、数据联动 |
| `file-upload.spec.ts` | 文件上传 | 文本上传、图片上传、拖拽区域、搜索、预览开关 |

## Element Plus 组件适配

`helpers/element-helper.ts` 封装了以下组件的操作方法:

| 组件 | 方法 |
|------|------|
| `el-input` | `fillInput`, `fillByPlaceholder`, `fillByLabel` |
| `el-select` | `selectByLabel`, `selectByPlaceholder` |
| `el-table` | `getTableRow`, `getTableCell`, `clickTableCheckbox`, `getTableCell` |
| `el-dialog` | `waitForDialog`, `closeDialog`, `clickDialogButton` |
| `el-tree` | `clickTreeNode`, `expandTreeNode` |
| `el-date-picker` | `fillDateRange`, `fillDatePicker` |
| `el-upload` | `uploadFile`, `uploadByDragDrop` |
| `el-pagination` | `goToPage` |
| `el-loading` | `waitForLoadingGone`, `waitForTableLoaded` |
| `el-message` | `confirmMessageBox`, `waitForSuccessMessage` |

## 登录缓存机制

1. **全局 Setup**: `tests/global.setup.ts` 通过 API 登录获取 token
2. **StorageState**: token 保存到 `playwright/.auth/admin.json`
3. **全项目复用**: Chromium/Firefox/WebKit 均使用同一份 storageState
4. **自动过期**: 缓存含过期时间，过期后自动重新登录
5. **验证码处理**: 若后端开启验证码，可使用 `loginViaPage` 通过浏览器登录

## Codegen 代码录制

使用 Playwright Codegen 快速生成测试代码骨架:

```bash
# 快捷脚本 (推荐) — 自动加载登录缓存
scripts\codegen.bat /system/user           # Windows
bash scripts/codegen.sh /system/user       # Linux/Mac

# npm 脚本
npm run codegen:user    # 录制用户管理页
npm run codegen:tree    # 录制树形演示页
npm run codegen:oss     # 录制文件管理页
npm run codegen:login   # 录制登录页 (无缓存)

# 录制登录并保存认证状态
npm run codegen:save-auth
```

录制后手动重构为 POM 结构。详细操作见 `docs/codegen-guide.md`。

## CI/CD 配置 (Jenkins)

`Jenkinsfile` 包含以下阶段:

- **Checkout**: 拉取代码
- **Install Dependencies**: 安装 npm 依赖 + Playwright 浏览器
- **Run E2E Tests**: 三浏览器并行测试 (Chromium / Firefox / WebKit)
- **Merge Reports**: 合并测试报告
- **post**: 归档 playwright-report 和 test-results 产物

支持参数化构建: 可选择浏览器 (all/chromium/firefox/webkit) 和有头模式开关。

## 注意事项

1. 确保后端已导入 SQL 初始化数据 (`ry_vue.sql`)
2. 默认测试账号 `admin/admin123` 需要存在且有完整权限
3. 文件上传测试会在 `test-data/` 目录创建临时文件
4. 失败时会生成 trace 文件，可通过 `npx playwright show-trace` 查看
