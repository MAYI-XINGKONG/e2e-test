import { Page, Locator, expect } from '@playwright/test';

/**
 * Element Plus 组件通用操作封装
 * 针对 el-input, el-select, el-table, el-dialog, el-tree, el-date-picker, el-upload 等
 */
export class ElementHelper {
  constructor(private page: Page) {}

  // ==================== el-input ====================
  async fillInput(locator: Locator, value: string) {
    await locator.click();
    await locator.clear();
    await locator.fill(value);
  }

  async fillByPlaceholder(placeholder: string, value: string) {
    const input = this.page.getByPlaceholder(placeholder);
    await this.fillInput(input, value);
  }

  async fillByLabel(label: string, value: string) {
    const input = this.page.locator(`.el-form-item:has-text("${label}")`).locator('input').first();
    await this.fillInput(input, value);
  }

  // ==================== el-select ====================
  async selectByLabel(label: string, optionText: string) {
    const formItem = this.page.locator(`.el-form-item:has-text("${label}")`);
    await formItem.locator('.el-select').first().click();
    await this.page.locator('.el-select-dropdown').locator(`.el-select-dropdown__item:has-text("${optionText}")`).click();
  }

  async selectByPlaceholder(placeholder: string, optionText: string) {
    const select = this.page.locator(`.el-select:has(input[placeholder="${placeholder}"])`);
    await select.click();
    await this.page.locator('.el-select-dropdown').locator(`.el-select-dropdown__item:has-text("${optionText}")`).click();
  }

  // ==================== el-table ====================
  async getTableRow(tableLocator: Locator, rowIndex: number) {
    return tableLocator.locator('.el-table__body-wrapper .el-table__row').nth(rowIndex);
  }

  async getTableCell(tableLocator: Locator, rowIndex: number, colIndex: number) {
    const row = await this.getTableRow(tableLocator, rowIndex);
    return row.locator('.el-table__cell').nth(colIndex);
  }

  async clickTableCheckbox(tableLocator: Locator, rowIndex: number) {
    const row = await this.getTableRow(tableLocator, rowIndex);
    await row.locator('.el-checkbox').first().click();
  }

  async getTableText(tableLocator: Locator, rowIndex: number, colIndex: number) {
    const cell = await this.getTableCell(tableLocator, rowIndex, colIndex);
    return (await cell.textContent())?.trim() || '';
  }

  // ==================== el-dialog ====================
  async waitForDialog(title?: string) {
    const dialog = title
      ? this.page.locator(`.el-dialog:has-text("${title}")`)
      : this.page.locator('.el-dialog').last();
    await dialog.waitFor({ state: 'visible' });
    return dialog;
  }

  async closeDialog(dialogLocator?: Locator) {
    const dialog = dialogLocator || this.page.locator('.el-dialog').last();
    await dialog.locator('.el-dialog__headerbtn').click();
    await dialog.waitFor({ state: 'hidden' });
  }

  async clickDialogButton(buttonText: string, dialogLocator?: Locator) {
    const dialog = dialogLocator || this.page.locator('.el-dialog').last();
    await dialog.locator(`.el-dialog__footer .el-button:has-text("${buttonText}")`).click();
  }

  // ==================== el-tree ====================
  async clickTreeNode(treeLocator: Locator, nodeText: string) {
    await treeLocator.locator(`.el-tree-node:has-text("${nodeText}")`).first().click();
  }

  async expandTreeNode(treeLocator: Locator, nodeText: string) {
    const node = treeLocator.locator(`.el-tree-node:has-text("${nodeText}")`).first();
    const expandBtn = node.locator('.el-tree-node__expand-icon').first();
    if (await expandBtn.isVisible()) {
      await expandBtn.click();
    }
  }

  // ==================== el-date-picker ====================
  async fillDateRange(startPlaceholder: string, endPlaceholder: string, startDate: string, endDate: string) {
    const startInput = this.page.getByPlaceholder(startPlaceholder);
    await startInput.click();
    await startInput.fill(startDate);

    const endInput = this.page.getByPlaceholder(endPlaceholder);
    await endInput.click();
    await endInput.fill(endDate);

    // 关闭日期面板
    await this.page.keyboard.press('Escape');
  }

  async fillDatePicker(placeholder: string, date: string) {
    const input = this.page.getByPlaceholder(placeholder);
    await input.click();
    await input.fill(date);
    await this.page.keyboard.press('Escape');
  }

  // ==================== el-message-box / el-message ====================
  async confirmMessageBox(buttonText = '确定') {
    await this.page.locator('.el-message-box').locator(`.el-button:has-text("${buttonText}")`).click();
  }

  async waitForSuccessMessage() {
    const msg = this.page.locator('.el-message--success').first();
    await msg.waitFor({ state: 'visible', timeout: 5000 });
    return msg;
  }

  // ==================== el-upload ====================
  async uploadFile(fileInputSelector: string, filePath: string) {
    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await this.page.locator(fileInputSelector).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);
  }

  async uploadByDragDrop(dropZoneLocator: Locator, filePath: string) {
    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await dropZoneLocator.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);
  }

  // ==================== el-pagination ====================
  async goToPage(totalLocator: Locator, pageNum: number) {
    const pagination = this.page.locator('.el-pagination').first();
    await pagination.locator('.el-input__inner').fill(String(pageNum));
    await pagination.locator('.el-input__inner').press('Enter');
    await this.page.waitForTimeout(500);
  }

  // ==================== 搜索/重置 ====================
  async clickSearchButton() {
    await this.page.locator('.el-button:has-text("搜索")').first().click();
    await this.page.waitForTimeout(500);
  }

  async clickResetButton() {
    await this.page.locator('.el-button:has-text("重置")').first().click();
    await this.page.waitForTimeout(500);
  }

  // ==================== el-loading ====================
  async waitForLoadingGone(timeout = 10000) {
    try {
      await this.page.locator('.el-loading-mask').waitFor({ state: 'hidden', timeout });
    } catch {
      // no loading mask appeared, that's fine
    }
  }

  // ==================== 通用等待表格加载 ====================
  async waitForTableLoaded(tableLocator?: Locator) {
    const table = tableLocator || this.page.locator('.el-table').first();
    await this.waitForLoadingGone();
    await expect(table).toBeVisible();
  }
}
