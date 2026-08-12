# Playwright Codegen 录制操作指南

> 适用于 RuoYi-Vue-Plus E2E 测试项目，使用 Playwright Codegen 自动生成测试代码骨架。

---

## 1. 什么是 Codegen

Playwright Codegen 是官方提供的录制工具，能在浏览器中实时操作页面，自动生成对应的 Playwright 测试代码。适合快速产出用例骨架，再手动重构为 POM 分层结构。

## 2. 启动录制

### 2.1 快捷脚本启动 (推荐)

```bash
# Windows
scripts\codegen.bat /system/user

# Linux/Mac
bash scripts/codegen.sh /system/user
```

脚本会自动：
- 读取 `.env` 中的 `BASE_URL`
- 加载 `playwright/.auth/admin.json` 登录缓存 (已登录状态录制)
- 以 TypeScript 格式输出

### 2.2 直接命令行启动

```bash
npx playwright codegen http://localhost:80/system/user --target=typescript
```

### 2.3 带登录缓存启动

```bash
npx playwright codegen http://localhost:80/system/user \
  --target=typescript \
  --load-storage=playwright/.auth/admin.json
```

### 2.4 录制登录流程 (无缓存)

```bash
scripts\codegen.bat /login --no-auth
```

### 2.5 指定输出文件

```bash
scripts\codegen.bat /system/user --output user-crud
# 生成: tests/user-crud.spec.ts
```

## 3. 常用录制目标

| 页面 | 路径 | 录制内容 |
|------|------|---------|
| 登录页 | `/login` | 登录流程、表单校验 (需 `--no-auth`) |
| 用户管理 | `/system/user` | CRUD、搜索、分页、部门树 |
| 部门管理 | `/system/dept` | 树形结构、新增编辑 |
| 角色管理 | `/system/role` | 权限分配 |
| 菜单管理 | `/system/menu` | 菜单树操作 |
| 树形演示 | `/demo/tree` | 树形表格、展开折叠 |
| 示例页面 | `/demo/demo` | 基础 CRUD |
| 文件管理 | `/system/oss` | 文件上传、预览 |
| 操作日志 | `/monitor/operlog` | 日志查询 |
| 字典管理 | `/system/dict` | 字典数据管理 |

## 4. Codegen 面板功能

启动后浏览器右侧有 Codegen 面板：

```
┌─────────────────────────────────────┐
│  Target: TypeScript                 │
│  Device: Desktop Chrome             │
│                                     │
│  [Record] [Pick Locator]            │
│                                     │
│  ─── 生成的代码 ───                 │
│  import { test, expect } from ...   │
│  test('test', async ({ page }) => { │
│    await page.goto('...');          │
│    await page.getBy...().click();   │
│  });                                │
└─────────────────────────────────────┘
```

### 4.1 Record 模式 (默认)

在页面上执行操作（点击、输入、选择），右侧面板实时生成代码。

### 4.2 Pick Locator 模式

点击面板中的靶心图标，然后悬停页面元素，获取精确的选择器。适合定位 Element Plus 组件。

## 5. Element Plus 组件录制技巧

### 5.1 el-input 输入框

**录制操作**: 点击输入框 → 输入文本

**生成代码**:
```typescript
await page.getByPlaceholder('请输入用户名称').fill('testuser');
```

**整理建议**: 使用 `getByPlaceholder` 或 `getByLabel`，避免依赖 CSS 选择器。

### 5.2 el-select 下拉框

**录制操作**: 点击下拉框 → 点击选项

**生成代码**:
```typescript
await page.locator('.el-select').first().click();
await page.getByText('正常').click();
```

**整理建议**: 封装为 `el.selectByLabel('状态', '正常')`。

### 5.3 el-table 表格

**录制操作**: 点击表格行中的操作按钮

**生成代码**:
```typescript
await page.getByRole('row', { name: 'admin' }).getByRole('button').click();
```

**整理建议**: 结合行数据定位，使用 `el.getTableRow(table, index)`。

### 5.4 el-dialog 对话框

**录制操作**: 点击新增按钮 → 填写表单 → 点击确定

**生成代码**:
```typescript
await page.getByRole('button', { name: '新增' }).click();
await page.locator('.el-dialog').getByPlaceholder('请输入用户昵称').fill('测试');
await page.getByRole('button', { name: '确 定' }).click();
```

**整理建议**: 使用 `el.waitForDialog('新增用户')` 等待对话框。

### 5.5 el-date-picker 日期选择器

**录制操作**: 点击日期输入框 → 选择日期

**生成代码**:
```typescript
await page.getByPlaceholder('开始日期').click();
await page.getByText('15').click();
```

**整理建议**: 使用 `el.fillDateRange()` 封装。

### 5.6 el-tree 树形组件

**录制操作**: 展开/点击树节点

**生成代码**:
```typescript
await page.locator('.el-tree-node__expand-icon').first().click();
await page.getByText('节点名称').click();
```

**整理建议**: 使用 `el.clickTreeNode(tree, '节点名')`。

### 5.7 el-upload 文件上传

**录制操作**: 点击上传按钮 → 选择文件

**生成代码**:
```typescript
const fileChooserPromise = page.waitForEvent('filechooser');
await page.getByRole('button', { name: '上传文件' }).click();
const fileChooser = await fileChooserPromise;
await fileChooser.setFiles('path/to/file.txt');
```

**整理建议**: 使用 `el.uploadFile()` 封装，文件路径使用 `path.resolve`。

## 6. 录制后重构流程

录制生成的是平铺代码，需要手动重构为 POM 分层结构：

### 步骤 1: 创建 Page Object

```typescript
// pages/xxx.page.ts
import { Page, Locator } from '@playwright/test';

export class XxxPage {
  readonly page: Page;
  readonly addButton: Locator;
  readonly searchInput: Locator;
  readonly dataTable: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addButton = page.getByRole('button', { name: '新增' });
    this.searchInput = page.getByPlaceholder('请输入关键词');
    this.dataTable = page.locator('.el-table').first();
  }

  async goto() {
    await this.page.goto('/xxx');
    await this.page.waitForLoadState('networkidle');
  }

  async search(keyword: string) {
    await this.searchInput.fill(keyword);
    await this.page.getByRole('button', { name: '搜索' }).click();
  }
}
```

### 步骤 2: 编写测试用例

```typescript
// tests/xxx.spec.ts
import { test, expect } from '@fixtures/test';
import { XxxPage } from '@pages/xxx.page';

test.describe('XXX 功能', () => {
  let xxxPage: XxxPage;

  test.beforeEach(async ({ page }) => {
    xxxPage = new XxxPage(page);
    await xxxPage.goto();
  });

  test('搜索功能', async () => {
    await xxxPage.search('admin');
    const rows = xxxPage.dataTable.locator('.el-table__row');
    await expect(rows.first()).toBeVisible();
  });
});
```

### 步骤 3: 替换为 ElementHelper

将硬编码的交互替换为 `el` helper 方法：

```typescript
// 替换前
await page.locator('.el-dialog').getByPlaceholder('输入').fill('值');
await page.getByRole('button', { name: '确 定' }).click();

// 替换后
await el.fillByLabel('字段名', '值');
await el.clickDialogButton('确 定');
```

## 7. 高级用法

### 7.1 模拟设备

```bash
npx playwright codegen --device="iPhone 14" http://localhost:80
```

### 7.2 模拟地理位置

```bash
npx playwright codegen --geolocation="39.9,116.4" --lang="zh-CN" http://localhost:80
```

### 7.3 生成 Python / Java 代码

```bash
npx playwright codegen --target=python http://localhost:80
npx playwright codegen --target=java http://localhost:80
```

### 7.4 保存认证状态

录制登录后保存 storageState 供后续复用：

```bash
npx playwright codegen --save-storage=playwright/.auth/admin.json http://localhost:80/login
```

### 7.5 使用已有 StorageState 录制

```bash
npx playwright codegen --load-storage=playwright/.auth/admin.json http://localhost:80/system/user
```

## 8. 注意事项

1. **验证码**: 若后端开启验证码，需先关闭 (`captchaEnabled=false`)，或使用 `--no-auth` 手动登录录制
2. **录制顺序**: 先录制页面加载，再录制交互操作
3. **等待策略**: 录制代码可能缺少等待，需手动补充 `waitForLoadState`、`waitForDialog` 等
4. **选择器质量**: 优先使用 `getByPlaceholder`、`getByLabel`、`getByText`，少用 CSS 选择器
5. **文件路径**: 上传文件录制的路径是绝对路径，重构时改为 `path.resolve(__dirname, ...)` 相对路径
6. **输出整理**: 录制代码仅作为骨架，必须重构为 POM 结构后才能纳入测试套件
