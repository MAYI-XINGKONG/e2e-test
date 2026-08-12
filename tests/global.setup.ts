import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const AUTH_DIR = path.resolve(__dirname, '../playwright/.auth');
const AUTH_FILE = path.join(AUTH_DIR, 'admin.json');

/**
 * 全局 Setup: 通过浏览器 UI 完成登录，保存 storageState
 * 比 API 登录更可靠 — 避免 storageState 注入时序问题
 */
setup('全局登录缓存', async ({ page }) => {
  // 如果缓存仍有效则跳过
  if (fs.existsSync(AUTH_FILE)) {
    try {
      const state = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8'));
      const expires = state.origins?.[0]?.localStorage?.find(
        (e: any) => e.name === 'Admin-Expires'
      );
      if (expires && Number(expires.value) > Date.now()) {
        console.log('登录缓存有效，跳过重复登录');
        return;
      }
    } catch {
      // 缓存文件损坏，重新登录
    }
  }

  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  console.log(`执行浏览器登录: ${username}`);

  // 1. 导航到登录页
  await page.goto('/login');
  await page.waitForLoadState('networkidle');

  // 2. 填写表单
  const loginForm = page.locator('.login-form');
  await loginForm.getByPlaceholder(/用户名|账号|Username/i).first().fill(username);
  await loginForm.getByPlaceholder(/密码|Password/i).first().fill(password);

  // 3. 点击登录
  await loginForm.locator('.submit-button, .el-button--primary').first().click();

  // 4. 等待跳转到首页（非登录页）
  await page.waitForURL(/\/(index|$)/, { timeout: 30000 });
  await expect(page.locator('.sidebar-container, .el-aside, .app-container').first()).toBeVisible({
    timeout: 10000,
  });

  // 5. 保存 storageState（包含浏览器实际的 localStorage + cookies）
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });

  console.log('浏览器登录完成，storageState 已保存');
});
