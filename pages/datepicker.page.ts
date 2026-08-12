import { Page, Locator, expect } from '@playwright/test';
import { ElementHelper } from '../helpers/element-helper';
import { ensureAuthToken } from '../helpers/auth';

/**
 * 日期选择器测试页面 POM
 * 基于用户管理页面的日期范围选择器进行测试
 */
export class DatePickerPage {
  readonly page: Page;
  readonly el: ElementHelper;

  readonly dateRangeEditor: Locator;
  readonly startInput: Locator;
  readonly endInput: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;
  readonly dataTable: Locator;

  constructor(page: Page) {
    this.page = page;
    this.el = new ElementHelper(page);

    this.dateRangeEditor = page.locator('.el-date-editor--daterange').first();
    this.startInput = this.page.getByPlaceholder('开始日期');
    this.endInput = this.page.getByPlaceholder('结束日期');
    this.searchButton = page.locator('.search-panel .el-button:has-text("搜索")').first();
    this.resetButton = page.locator('.search-panel .el-button:has-text("重置")').first();
    this.dataTable = page.locator('.el-table').first();
  }

  /** 打开用户管理页面 (含日期范围选择器) */
  async goto() {
    await ensureAuthToken(this.page);
    await this.page.goto('/system/user');
    await this.page.waitForLoadState('networkidle');
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 通过日期面板选择日期 */
  async selectDateFromPanel(date: string) {
    await this.startInput.click();
    // 等待日期面板出现
    await this.page.locator('.el-date-picker').first().waitFor({ state: 'visible' });

    // 输入日期
    await this.startInput.fill(date);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(300);
  }

  /** 选择日期范围 */
  async selectDateRange(startDate: string, endDate: string) {
    await this.startInput.click();
    await this.startInput.fill(startDate);

    await this.endInput.click();
    await this.endInput.fill(endDate);

    // 关闭面板
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(300);
  }

  /** 使用日期范围搜索 */
  async searchWithDateRange(startDate: string, endDate: string) {
    await this.selectDateRange(startDate, endDate);
    await this.searchButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 验证日期范围选择器值 */
  async expectDateRangeValue(startValue: string, endValue: string) {
    await expect(this.startInput).toHaveValue(startValue);
    await expect(this.endInput).toHaveValue(endValue);
  }

  /** 清除日期 */
  async clearDateRange() {
    await this.resetButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 获取表格行数 */
  async getRowCount(): Promise<number> {
    return this.dataTable.locator('.el-table__body-wrapper .el-table__row').count();
  }
}
