import { Page, Locator, expect } from '@playwright/test';
import { ensureAuthToken } from '../helpers/auth';

/**
 * 公共布局 POM (侧边栏、顶部导航)
 */
export class LayoutPage {
  readonly page: Page;
  readonly sidebar: Locator;
  readonly topbar: Locator;
  readonly avatarDropdown: Locator;
  readonly breadcrumb: Locator;

  constructor(page: Page) {
    this.page = page;
    this.sidebar = page.locator('.sidebar-container, .el-aside').first();
    this.topbar = page.locator('.navbar, .el-header').first();
    this.avatarDropdown = this.topbar.locator('.el-dropdown, .avatar-container').first();
    this.breadcrumb = page.locator('.el-breadcrumb').first();
  }

  /** 通过侧边栏菜单导航 */
  async navigateTo(menuText: string, subMenuText?: string) {
    // 点击一级菜单
    const menuItem = this.sidebar.locator(`.el-menu-item, .el-sub-menu__title`).filter({ hasText: menuText }).first();
    await menuItem.click();
    await this.page.waitForTimeout(300);

    if (subMenuText) {
      const subItem = this.sidebar.locator(`.el-menu-item`).filter({ hasText: subMenuText }).first();
      await subItem.click();
    }

    await this.page.waitForLoadState('networkidle');
  }

  /** 通过 URL 直接导航 */
  async goto(url: string) {
    await ensureAuthToken(this.page);
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle');
  }

  /** 退出登录 */
  async logout() {
    await this.avatarDropdown.click();
    const logoutBtn = this.page.locator('.el-dropdown-menu .el-dropdown-menu__item').filter({ hasText: /退出|Logout/ }).first();
    await logoutBtn.click();
    await this.page.waitForURL(/\/login/);
  }

  /** 检查当前页面标题 */
  async expectPageTitle(title: string) {
    await expect(this.breadcrumb).toContainText(title);
  }
}
