import { Page, Locator, expect } from '@playwright/test';
import { ElementHelper } from '../helpers/element-helper';
import { ensureAuthToken } from '../helpers/auth';

/**
 * 用户管理页面 POM
 * 对应: /system/user
 */
export class UserManagePage {
  readonly page: Page;
  readonly el: ElementHelper;

  // 搜索区域
  readonly searchPanel: Locator;
  readonly userNameInput: Locator;
  readonly nickNameInput: Locator;
  readonly phoneInput: Locator;
  readonly statusSelect: Locator;
  readonly dateRangePicker: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;

  // 表格区域
  readonly tablePanel: Locator;
  readonly dataTable: Locator;
  readonly addButton: Locator;
  readonly editButton: Locator;
  readonly deleteButton: Locator;
  readonly pagination: Locator;

  // 对话框
  readonly dialog: Locator;

  // 部门树
  readonly deptTree: Locator;

  constructor(page: Page) {
    this.page = page;
    this.el = new ElementHelper(page);

    this.searchPanel = page.locator('.search-panel').first();
    this.userNameInput = page.getByPlaceholder('请输入用户名称');
    this.nickNameInput = page.getByPlaceholder('请输入用户昵称');
    this.phoneInput = page.getByPlaceholder('请输入手机号码');
    this.statusSelect = page.locator('.el-form-item:has-text("状态")').locator('.el-select').first();
    this.dateRangePicker = page.locator('.el-date-editor--daterange').first();
    this.searchButton = page.locator('.search-panel .el-button:has-text("搜索")');
    this.resetButton = page.locator('.search-panel .el-button:has-text("重置")');

    this.tablePanel = page.locator('.table-panel').first();
    this.dataTable = this.tablePanel.locator('.el-table').first();
    this.addButton = this.tablePanel.locator('.el-button:has-text("新增")').first();
    this.editButton = this.tablePanel.locator('.el-button:has-text("修改")').first();
    this.deleteButton = this.tablePanel.locator('.el-button:has-text("删除")').first();
    this.pagination = page.locator('.el-pagination').first();

    this.dialog = page.locator('.el-dialog').last();

    this.deptTree = page.locator('.el-tree').first();
  }

  async goto() {
    await ensureAuthToken(this.page);
    await this.page.goto('/system/user');
    await this.page.waitForLoadState('networkidle');
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 搜索用户 */
  async search(userName?: string, nickName?: string, phone?: string) {
    if (userName) await this.userNameInput.fill(userName);
    if (nickName) await this.nickNameInput.fill(nickName);
    if (phone) await this.phoneInput.fill(phone);
    await this.searchButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 重置搜索 */
  async resetSearch() {
    await this.resetButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 新增用户 */
  async addUser(userData: {
    nickName: string;
    userName: string;
    password: string;
    deptId?: string;
    phoneNumber?: string;
    email?: string;
    gender?: string;
    status?: string;
  }) {
    await this.addButton.click();
    const dialog = await this.el.waitForDialog('新增用户');

    await dialog.locator('input[placeholder="请输入用户昵称"]').fill(userData.nickName);
    await dialog.locator('input[placeholder="请输入用户名称"]').fill(userData.userName);
    await dialog.locator('input[placeholder="请输入用户密码"]').fill(userData.password);

    if (userData.phoneNumber) {
      await dialog.locator('input[placeholder="请输入手机号码"]').fill(userData.phoneNumber);
    }
    if (userData.email) {
      await dialog.locator('input[placeholder="请输入邮箱"]').fill(userData.email);
    }

    await this.el.clickDialogButton('确 定', dialog);
    await this.el.waitForSuccessMessage();
  }

  /** 修改用户 (点击行操作按钮) */
  async editUserByRow(rowIndex: number) {
    const row = await this.el.getTableRow(this.dataTable, rowIndex);
    await row.locator('.el-button:has-text("修改"), [class*="icon-Edit"], .el-icon').filter({ hasText: /修改|Edit/ }).first().click();
    await this.el.waitForDialog('修改用户');
  }

  /** 删除用户 (点击行操作按钮) */
  async deleteUserByRow(rowIndex: number) {
    const row = await this.el.getTableRow(this.dataTable, rowIndex);
    await row.locator('.el-button:has-text("删除"), [class*="icon-Delete"]').first().click();
    await this.el.confirmMessageBox();
    await this.el.waitForSuccessMessage();
  }

  /** 获取表格行数 */
  async getRowCount(): Promise<number> {
    return this.dataTable.locator('.el-table__body-wrapper .el-table__row').count();
  }

  /** 获取指定行指定列的文本 */
  async getCellText(rowIndex: number, colIndex: number): Promise<string> {
    return this.el.getTableText(this.dataTable, rowIndex, colIndex);
  }

  /** 通过部门树筛选 */
  async filterByDept(deptName: string) {
    await this.el.clickTreeNode(this.deptTree, deptName);
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 翻页 */
  async goToPage(pageNum: number) {
    await this.el.goToPage(this.pagination, pageNum);
    await this.el.waitForTableLoaded(this.dataTable);
  }
}
