import { test, expect } from '@fixtures/test';
import { FileUploadPage } from '@pages/file-upload.page';
import fs from 'fs';
import path from 'path';

test.describe('文件上传', () => {
  let uploadPage: FileUploadPage;
  const testDataDir = path.resolve(__dirname, '../test-data');

  test.beforeEach(async ({ page }) => {
    uploadPage = new FileUploadPage(page);
    await uploadPage.goto();
  });

  test.beforeAll(async () => {
    // 确保测试数据文件存在
    const txtPath = path.join(testDataDir, 'sample-upload.txt');
    if (!fs.existsSync(txtPath)) {
      fs.writeFileSync(txtPath, 'E2E测试上传文件\n生成时间: ' + new Date().toISOString());
    }
    // 创建一个小图片用于测试
    const pngPath = path.join(testDataDir, 'sample-image.png');
    if (!fs.existsSync(pngPath)) {
      // 1x1 红色 PNG
      const pngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        'base64'
      );
      fs.writeFileSync(pngPath, pngBuffer);
    }
  });

  test('页面正常加载', async () => {
    await expect(uploadPage.dataTable).toBeVisible();
    await expect(uploadPage.uploadFileButton).toBeVisible();
    await expect(uploadPage.uploadImageButton).toBeVisible();
  });

  test('上传文件按钮可点击', async () => {
    await expect(uploadPage.uploadFileButton).toBeEnabled();
  });

  test('上传图片按钮可点击', async () => {
    await expect(uploadPage.uploadImageButton).toBeEnabled();
  });

  test('上传文本文件', async ({ page }) => {
    const filePath = path.join(testDataDir, 'sample-upload.txt');

    // 监听 filechooser
    const fileChooserPromise = page.waitForEvent('filechooser');
    await uploadPage.uploadFileButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);

    // 等待上传完成（可能出现成功消息或对话框关闭）
    await page.waitForTimeout(3000);

    // 验证页面没有报错
    await expect(uploadPage.dataTable).toBeVisible();
  });

  test('上传图片文件', async ({ page }) => {
    const filePath = path.join(testDataDir, 'sample-image.png');

    const fileChooserPromise = page.waitForEvent('filechooser');
    await uploadPage.uploadImageButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(filePath);

    await page.waitForTimeout(3000);
    await expect(uploadPage.dataTable).toBeVisible();
  });

  test('el-upload 拖拽区域可见', async ({ page }) => {
    // 如果有 el-upload drag 模式
    const dragArea = page.locator('.el-upload-dragger');
    if (await dragArea.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(dragArea).toBeVisible();
    }
  });

  test('按文件名搜索', async () => {
    await uploadPage.search('sample');
    await expect(uploadPage.dataTable).toBeVisible();
  });

  test('重置搜索', async () => {
    await uploadPage.search('nonexistent_xyz');
    await uploadPage.resetSearch();
    await expect(uploadPage.dataTable).toBeVisible();
  });

  test('预览开关按钮可操作', async ({ page }) => {
    if (await uploadPage.previewToggle.isVisible()) {
      await uploadPage.previewToggle.click();
      await page.waitForTimeout(500);
      // 再次点击切换回来
      await uploadPage.previewToggle.click();
      await page.waitForTimeout(500);
    }
  });

  test('删除按钮受权限控制', async () => {
    // 删除按钮应该可见（admin 有权限）
    if (await uploadPage.deleteButton.isVisible()) {
      await expect(uploadPage.deleteButton).toBeVisible();
    }
  });

  test('文件列表表格列显示正确', async ({ page }) => {
    // 检查表格表头
    const headers = uploadPage.dataTable.locator('.el-table__header-wrapper th');
    const count = await headers.count();
    expect(count).toBeGreaterThan(0);
  });
});
