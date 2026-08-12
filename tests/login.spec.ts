import { test, expect } from '@fixtures/test';
import { LoginPage } from '@pages/login.page';
import { LayoutPage } from '@pages/layout.page';

test.describe('登录功能', () => {
  let loginPage: LoginPage;

  test.use({ storageState: { cookies: [], origins: [] } }); // 登录页不使用缓存

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('页面元素正常加载', async () => {
    await loginPage.expectVisible();
  });

  test('空用户名提交应显示校验错误', async ({ page }) => {
    await loginPage.usernameInput.clear();
    await loginPage.passwordInput.fill('admin123');
    await loginPage.loginButton.click();
    await loginPage.expectValidationError('username', '不能为空');
  });

  test('空密码提交应显示校验错误', async ({ page }) => {
    await loginPage.usernameInput.fill('admin');
    await loginPage.passwordInput.clear();
    await loginPage.loginButton.click();
    await loginPage.expectValidationError('password', '不能为空');
  });

  test('错误密码登录应提示失败', async ({ page }) => {
    await loginPage.login('admin', 'wrong_password');
    await loginPage.expectErrorMessage(/密码|错误|fail/i);
  });

  test('正确账号密码登录成功', async ({ page }) => {
    await loginPage.loginAndWait('admin', 'admin123');
    // 验证跳转到首页
    await expect(page).toHaveURL(/\/(index|$)/);
    // 验证页面包含布局元素
    const layout = new LayoutPage(page);
    await expect(layout.sidebar).toBeVisible();
  });

  test('记住密码勾选框可点击', async ({ page }) => {
    await loginPage.rememberMeCheckbox.click();
    await expect(loginPage.rememberMeCheckbox.locator('input')).toBeChecked();
  });

  test('登录后 token 存入 localStorage', async ({ page }) => {
    await loginPage.loginAndWait('admin', 'admin123');
    const token = await page.evaluate(() => localStorage.getItem('Admin-Token'));
    expect(token).toBeTruthy();
    expect(token!.length).toBeGreaterThan(10);
  });
});
