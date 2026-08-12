import { Page, Locator, expect } from '@playwright/test';

/**
 * 登录页面 POM
 * 对应: /login
 */
export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly codeInput: Locator;
  readonly loginButton: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly captchaImage: Locator;
  readonly loginForm: Locator;

  constructor(page: Page) {
    this.page = page;
    this.loginForm = page.locator('.login-form');
    this.usernameInput = this.loginForm.getByPlaceholder(/用户名|账号|Username/i).first();
    this.passwordInput = this.loginForm.getByPlaceholder(/密码|Password/i).first();
    this.codeInput = this.loginForm.getByPlaceholder(/验证码|code/i);
    this.loginButton = this.loginForm.locator('.submit-button, .el-button--primary').first();
    this.rememberMeCheckbox = this.loginForm.locator('.el-checkbox').first();
    this.captchaImage = this.loginForm.locator('.login-code-img');
  }

  async goto() {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
  }

  async login(username: string, password: string, code?: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);

    if (code && (await this.codeInput.isVisible({ timeout: 2000 }).catch(() => false))) {
      await this.codeInput.fill(code);
    }

    await this.loginButton.click();
  }

  async loginAndWait(username: string, password: string, code?: string) {
    await this.login(username, password, code);
    await this.page.waitForURL(/\/(index|$)/, { timeout: 30000 });
  }

  async expectVisible() {
    await expect(this.loginForm).toBeVisible();
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
  }

  async expectErrorMessage(message: string | RegExp) {
    const error = typeof message === 'string'
      ? this.page.locator(`.el-message--error:has-text("${message}")`)
      : this.page.locator('.el-message--error').filter({ hasText: message });
    await expect(error).toBeVisible({ timeout: 5000 });
  }

  async expectValidationError(field: 'username' | 'password' | 'code', message: string) {
    const formItem = this.loginForm.locator('.el-form-item').nth(
      field === 'username' ? 0 : field === 'password' ? 1 : 2
    );
    const errorTip = formItem.locator('.el-form-item__error');
    await expect(errorTip).toContainText(message);
  }
}
