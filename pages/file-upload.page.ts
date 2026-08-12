import { Page, Locator, expect } from '@playwright/test';
import { ElementHelper } from '../helpers/element-helper';
import { ensureAuthToken } from '../helpers/auth';
import path from 'path';

/**
 * 文件上传页面 POM
 * 对应: /system/oss
 */
export class FileUploadPage {
  readonly page: Page;
  readonly el: ElementHelper;

  readonly searchPanel: Locator;
  readonly fileNameInput: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;

  readonly tablePanel: Locator;
  readonly dataTable: Locator;
  readonly uploadFileButton: Locator;
  readonly uploadImageButton: Locator;
  readonly deleteButton: Locator;
  readonly previewToggle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.el = new ElementHelper(page);

    this.searchPanel = page.locator('.search-panel').first();
    this.fileNameInput = page.getByPlaceholder('请输入文件名');
    this.searchButton = this.searchPanel.locator('.el-button:has-text("搜索")');
    this.resetButton = this.searchPanel.locator('.el-button:has-text("重置")');

    this.tablePanel = page.locator('.table-panel').first();
    this.dataTable = this.tablePanel.locator('.el-table').first();
    this.uploadFileButton = this.tablePanel.locator('.el-button:has-text("上传文件")').first();
    this.uploadImageButton = this.tablePanel.locator('.el-button:has-text("上传图片")').first();
    this.deleteButton = this.tablePanel.locator('.el-button:has-text("删除")').first();
    this.previewToggle = this.tablePanel.locator('.el-button:has-text("预览开关")').first();
  }

  async goto() {
    await ensureAuthToken(this.page);
    await this.page.goto('/system/oss');
    await this.page.waitForLoadState('networkidle');
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 上传文件 */
  async uploadFile(fileName?: string) {
    const filePath = fileName
      ? path.resolve(__dirname, '../test-data', fileName)
      : path.resolve(__dirname, '../test-data/sample-upload.txt');

    // 监听 filechooser
    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await this.uploadFileButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);

    // 等待上传完成
    await this.page.waitForTimeout(2000);
  }

  /** 上传图片 */
  async uploadImage(fileName?: string) {
    const filePath = fileName
      ? path.resolve(__dirname, '../test-data', fileName)
      : path.resolve(__dirname, '../test-data/sample-image.png');

    const fileChooserPromise = this.page.waitForEvent('filechooser');
    await this.uploadImageButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);

    await this.page.waitForTimeout(2000);
  }

  /** 搜索文件 */
  async search(fileName: string) {
    await this.fileNameInput.fill(fileName);
    await this.searchButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 重置搜索 */
  async resetSearch() {
    await this.resetButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 删除文件 (通过行操作) */
  async deleteFileByRow(rowIndex: number) {
    const row = await this.el.getTableRow(this.dataTable, rowIndex);
    await row.locator('.el-button:has-text("删除"), [class*="icon-Delete"]').first().click();
    await this.el.confirmMessageBox();
    await this.el.waitForSuccessMessage();
  }

  /** 获取表格行数 */
  async getRowCount(): Promise<number> {
    return this.dataTable.locator('.el-table__body-wrapper .el-table__row').count();
  }

  /** 获取文件名 */
  async getFileName(rowIndex: number): Promise<string> {
    return this.el.getTableText(this.dataTable, rowIndex, 1);
  }

  /** 切换预览 */
  async togglePreview() {
    await this.previewToggle.click();
    await this.page.waitForTimeout(500);
  }

  /** 验证上传成功 */
  async expectUploadSuccess(fileName: string) {
    await this.search(fileName);
    const rowCount = await this.getRowCount();
    expect(rowCount).toBeGreaterThan(0);
  }
}
