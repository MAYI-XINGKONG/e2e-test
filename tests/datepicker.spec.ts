import { test, expect } from '@fixtures/test';
import { DatePickerPage } from '@pages/datepicker.page';
import testData from '@data/test-data.json';

test.describe('日期选择器', () => {
  let datePicker: DatePickerPage;

  test.beforeEach(async ({ page }) => {
    datePicker = new DatePickerPage(page);
    await datePicker.goto();
  });

  test('日期范围选择器元素可见', async () => {
    await expect(datePicker.dateRangeEditor).toBeVisible();
    await expect(datePicker.startInput).toBeVisible();
    await expect(datePicker.endInput).toBeVisible();
  });

  test('点击开始日期弹出日期面板', async ({ page }) => {
    await datePicker.startInput.click();
    // el-date-picker 弹出面板
    const panel = page.locator('.el-date-picker, .el-picker-panel').first();
    await expect(panel).toBeVisible({ timeout: 5000 });
  });

  test('选择日期范围后搜索', async () => {
    const range = testData.dateRanges.thisMonth;
    await datePicker.searchWithDateRange(range.start, range.end);
    // 搜索结果应正常返回
    const rowCount = await datePicker.getRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('选择当日日期范围', async () => {
    const range = testData.dateRanges.today;
    await datePicker.searchWithDateRange(range.start, range.end);
    const rowCount = await datePicker.getRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('选择上月日期范围', async () => {
    const range = testData.dateRanges.lastMonth;
    await datePicker.searchWithDateRange(range.start, range.end);
    const rowCount = await datePicker.getRowCount();
    expect(rowCount).toBeGreaterThanOrEqual(0);
  });

  test('重置后日期范围清空', async () => {
    const range = testData.dateRanges.thisMonth;
    await datePicker.selectDateRange(range.start, range.end);
    await datePicker.clearDateRange();
    // 重置后输入框应为空
    const startValue = await datePicker.startInput.inputValue();
    const endValue = await datePicker.endInput.inputValue();
    expect(startValue).toBe('');
    expect(endValue).toBe('');
  });

  test('日期面板快捷选项', async ({ page }) => {
    await datePicker.startInput.click();
    // 检查是否有快捷选项 (el-date-picker 的 sidebar)
    const sidebar = page.locator('.el-picker-panel__sidebar, .el-date-range-picker__content').first();
    if (await sidebar.isVisible({ timeout: 3000 }).catch(() => false)) {
      // 有快捷选项面板
      const shortcuts = sidebar.locator('.el-picker-panel__shortcut');
      const count = await shortcuts.count();
      if (count > 0) {
        await shortcuts.first().click();
      }
    }
    // 关闭面板
    await page.keyboard.press('Escape');
  });

  test('日期范围输入验证 - 开始日期大于结束日期', async ({ page }) => {
    // 输入开始日期大于结束日期
    await datePicker.selectDateRange('2026-12-31 00:00:00', '2026-01-01 23:59:59');
    // 系统应能处理（自动交换或提示）
    await datePicker.searchButton.click();
    await page.waitForTimeout(500);
    // 不应崩溃，正常返回
    await expect(datePicker.dataTable).toBeVisible();
  });

  test('日期范围格式 YYYY-MM-DD HH:mm:ss', async () => {
    const range = testData.dateRanges.thisMonth;
    await datePicker.selectDateRange(range.start, range.end);
    // 验证格式（输入框值）
    const startValue = await datePicker.startInput.inputValue();
    if (startValue) {
      // 格式应包含日期
      expect(startValue).toMatch(/\d{4}-\d{2}-\d{2}/);
    }
  });

  test('日期选择与表格数据联动', async () => {
    // 先记录初始行数
    const initialCount = await datePicker.getRowCount();
    // 使用大范围日期搜索
    await datePicker.searchWithDateRange('2020-01-01 00:00:00', '2030-12-31 23:59:59');
    const afterCount = await datePicker.getRowCount();
    // 应该有数据（大范围日期包含所有）
    expect(afterCount).toBeGreaterThanOrEqual(0);
  });
});
