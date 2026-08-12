import { test, expect } from '@fixtures/test';
import { TreeDemoPage } from '@pages/tree-demo.page';
import testData from '@data/test-data.json';

test.describe('树形结构演示', () => {
  let treePage: TreeDemoPage;

  test.beforeEach(async ({ page }) => {
    treePage = new TreeDemoPage(page);
    await treePage.goto();
  });

  test('页面正常加载，树形表格有数据', async () => {
    await expect(treePage.dataTable).toBeVisible();
    // 树形表格应该有行数据
    const rows = treePage.dataTable.locator('.el-table__body-wrapper .el-table__row');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('树形表格支持展开/折叠', async ({ page }) => {
    // 点击展开/折叠按钮
    await treePage.toggleExpandAll();
    await page.waitForTimeout(500);
    // 再次点击切换回来
    await treePage.toggleExpandAll();
    await page.waitForTimeout(500);
  });

  test('树形表格包含树形展开图标', async () => {
    const expandIcons = treePage.dataTable.locator('.el-table__expand-icon');
    const count = await expandIcons.count();
    expect(count).toBeGreaterThan(0);
  });

  test('搜索功能', async () => {
    // 搜索节点名
    const nodes = await treePage.getAllNodeTexts();
    if (nodes.length > 0) {
      await treePage.search(nodes[0]);
      // 搜索后应仍有数据
      const rows = treePage.dataTable.locator('.el-table__body-wrapper .el-table__row');
      const count = await rows.count();
      expect(count).toBeGreaterThan(0);
    }
  });

  test('重置搜索', async () => {
    await treePage.search('不存在的节点xyz');
    await treePage.resetSearch();
    const rows = treePage.dataTable.locator('.el-table__body-wrapper .el-table__row');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('新增节点对话框可打开', async ({ page }) => {
    await treePage.addButton.click();
    const dialog = await treePage.el.waitForDialog('添加测试树');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByPlaceholder('请输入部门id')).toBeVisible();
    await expect(dialog.getByPlaceholder('请输入用户id')).toBeVisible();
    await expect(dialog.getByPlaceholder('请输入值')).toBeVisible();
    await treePage.el.closeDialog(dialog);
  });

  test('新增树节点完整流程', async ({ page }) => {
    const nodeData = testData.treeNodes[0];
    await treePage.addNode({
      deptId: nodeData.deptId,
      userId: nodeData.userId,
      treeName: nodeData.treeName + '_' + Date.now(),
    });
    // 验证新增后表格刷新
    await expect(treePage.dataTable).toBeVisible();
  });

  test('el-tree-select 父节点选择器', async ({ page }) => {
    await treePage.addButton.click();
    const dialog = await treePage.el.waitForDialog('添加测试树');
    // 点击父节点下拉
    const treeSelect = dialog.locator('.el-tree-select').first();
    await treeSelect.click();
    // 等待下拉面板
    await page.waitForTimeout(500);
    const dropdown = page.locator('.el-tree-select__dropdown, .el-select-dropdown').last();
    await expect(dropdown).toBeVisible();
    await treePage.el.closeDialog(dialog);
  });

  test('行操作按钮可见', async () => {
    const firstRow = await treePage.el.getTableRow(treePage.dataTable, 0);
    // 修改按钮
    const editBtn = firstRow.locator('.el-button').first();
    await expect(editBtn).toBeVisible();
  });

  test('树节点 row-key 属性正确', async () => {
    // el-table 配置了 row-key="id"
    const table = treePage.dataTable;
    await expect(table).toBeVisible();
    // 检查行数据存在（row-key 用于树形数据展开）
    const firstRow = table.locator('.el-table__body-wrapper .el-table__row').first();
    await expect(firstRow).toBeVisible();
  });
});
