import { Page, Locator, expect } from '@playwright/test';
import { ElementHelper } from '../helpers/element-helper';
import { ensureAuthToken } from '../helpers/auth';

/**
 * 树形演示页面 POM
 * 对应: /demo/tree
 */
export class TreeDemoPage {
  readonly page: Page;
  readonly el: ElementHelper;

  readonly searchPanel: Locator;
  readonly treeNameInput: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;

  readonly tablePanel: Locator;
  readonly dataTable: Locator;
  readonly addButton: Locator;
  readonly expandToggleButton: Locator;

  readonly dialog: Locator;

  constructor(page: Page) {
    this.page = page;
    this.el = new ElementHelper(page);

    this.searchPanel = page.locator('.search-panel').first();
    this.treeNameInput = page.getByPlaceholder('请输入树节点名');
    this.searchButton = this.searchPanel.locator('.el-button:has-text("搜索")');
    this.resetButton = this.searchPanel.locator('.el-button:has-text("重置")');

    this.tablePanel = page.locator('.table-panel').first();
    this.dataTable = this.tablePanel.locator('.el-table').first();
    this.addButton = this.tablePanel.locator('.el-button:has-text("新增")').first();
    this.expandToggleButton = this.tablePanel.locator('.el-button:has-text("展开")').first();

    this.dialog = page.locator('.el-dialog').last();
  }

  async goto() {
    await ensureAuthToken(this.page);
    await this.page.goto('/demo/tree');
    await this.page.waitForLoadState('networkidle');
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 搜索 */
  async search(treeName: string) {
    await this.treeNameInput.fill(treeName);
    await this.searchButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 重置 */
  async resetSearch() {
    await this.resetButton.click();
    await this.el.waitForTableLoaded(this.dataTable);
  }

  /** 新增节点 */
  async addNode(nodeData: { parentName?: string; deptId: string; userId: string; treeName: string }) {
    await this.addButton.click();
    const dialog = await this.el.waitForDialog('添加测试树');

    if (nodeData.parentName) {
      // 选择父节点
      const treeSelect = dialog.locator('.el-tree-select').first();
      await treeSelect.click();
      await this.page.locator('.el-tree-select__dropdown').locator(`.el-tree-node:has-text("${nodeData.parentName}")`).first().click();
    }

    await dialog.locator('input[placeholder="请输入部门id"]').fill(nodeData.deptId);
    await dialog.locator('input[placeholder="请输入用户id"]').fill(nodeData.userId);
    await dialog.locator('input[placeholder="请输入值"]').fill(nodeData.treeName);

    await this.el.clickDialogButton('确 定', dialog);
    await this.el.waitForSuccessMessage();
  }

  /** 展开/折叠 */
  async toggleExpandAll() {
    await this.expandToggleButton.click();
    await this.page.waitForTimeout(500);
  }

  /** 获取所有树节点文本 */
  async getAllNodeTexts(): Promise<string[]> {
    const cells = this.dataTable.locator('.el-table__body-wrapper td:nth-child(4)');
    const texts: string[] = [];
    const count = await cells.count();
    for (let i = 0; i < count; i++) {
      const text = (await cells.nth(i).textContent())?.trim();
      if (text) texts.push(text);
    }
    return texts;
  }

  /** 检查树节点存在 */
  async expectNodeVisible(nodeText: string) {
    await expect(
      this.dataTable.locator(`.el-table__row:has-text("${nodeText}")`).first()
    ).toBeVisible();
  }
}
