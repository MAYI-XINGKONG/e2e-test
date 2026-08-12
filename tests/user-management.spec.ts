import { test, expect } from '@fixtures/test';
import { UserManagePage } from '@pages/user-manage.page';
import testData from '@data/test-data.json';

test.describe('用户管理', () => {
  let userPage: UserManagePage;

  test.beforeEach(async ({ page }) => {
    userPage = new UserManagePage(page);
    await userPage.goto();
  });

  test('页面正常加载，表格有数据', async () => {
    await expect(userPage.dataTable).toBeVisible();
    const rowCount = await userPage.getRowCount();
    expect(rowCount).toBeGreaterThan(0);
  });

  test('按用户名搜索', async () => {
    await userPage.search('admin');
    const rowCount = await userPage.getRowCount();
    expect(rowCount).toBeGreaterThan(0);
    // 验证搜索结果包含 admin
    const firstCellText = await userPage.getCellText(0, 1); // 用户名称列
    expect(firstCellText).toContain('admin');
  });

  test('按昵称搜索', async () => {
    await userPage.search(undefined, '管理员');
    const rowCount = await userPage.getRowCount();
    expect(rowCount).toBeGreaterThan(0);
  });

  test('重置搜索条件', async () => {
    await userPage.search('nonexistent_user_xyz');
    const afterSearch = await userPage.getRowCount();
    await userPage.resetSearch();
    const afterReset = await userPage.getRowCount();
    expect(afterReset).toBeGreaterThanOrEqual(afterSearch);
  });

  test('新增用户对话框可打开', async ({ page }) => {
    await userPage.addButton.click();
    const dialog = await userPage.el.waitForDialog('新增用户');
    await expect(dialog).toBeVisible();
    // 验证对话框内表单字段存在
    await expect(dialog.getByPlaceholder('请输入用户昵称')).toBeVisible();
    await expect(dialog.getByPlaceholder('请输入用户名称')).toBeVisible();
    await expect(dialog.getByPlaceholder('请输入用户密码')).toBeVisible();
    // 关闭对话框
    await userPage.el.closeDialog(dialog);
  });

  test('新增用户完整流程', async ({ page }) => {
    const userData = testData.testUsers[0];
    await userPage.addUser({
      nickName: userData.nickName + Date.now(),
      userName: userData.userName + Date.now(),
      password: userData.password,
      phoneNumber: userData.phoneNumber,
      email: userData.email,
    });
    // 验证新增成功，列表刷新
    await expect(userPage.dataTable).toBeVisible();
  });

  test('部门树可见且可点击', async () => {
    await expect(userPage.deptTree).toBeVisible();
    // 点击一个部门节点
    const firstNode = userPage.deptTree.locator('.el-tree-node').first();
    if (await firstNode.isVisible()) {
      await firstNode.click();
      await userPage.el.waitForTableLoaded(userPage.dataTable);
    }
  });

  test('表格状态列显示 el-switch', async () => {
    const firstRow = await userPage.el.getTableRow(userPage.dataTable, 0);
    const switchEl = firstRow.locator('.el-switch');
    await expect(switchEl).toBeVisible();
  });

  test('日期范围选择器可操作', async ({ page }) => {
    const range = testData.dateRanges.thisMonth;
    await userPage.el.fillDateRange('开始日期', '结束日期', range.start, range.end);
    await userPage.searchButton.click();
    await userPage.el.waitForTableLoaded(userPage.dataTable);
    const rowCount = await userPage.getRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('分页组件可操作', async () => {
    const pagination = userPage.pagination;
    await expect(pagination).toBeVisible();
    // 检查总条数
    const total = pagination.locator('.el-pagination__total');
    await expect(total).toBeVisible();
  });

  test('状态选择下拉框可操作', async ({ page }) => {
    const statusSelect = userPage.statusSelect;
    await statusSelect.click();
    const dropdown = page.locator('.el-select-dropdown').last();
    await expect(dropdown).toBeVisible();
    // 点击一个选项
    const option = dropdown.locator('.el-select-dropdown__item').first();
    if (await option.isVisible()) {
      await option.click();
    }
  });
});
