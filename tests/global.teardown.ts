import { test as teardown } from '@playwright/test';
import fs from 'fs';
import path from 'path';

teardown('清理临时文件', async () => {
  // 清理测试上传的临时文件
  const uploadDir = path.resolve(__dirname, '../test-data/uploads');
  if (fs.existsSync(uploadDir)) {
    const files = fs.readdirSync(uploadDir).filter(f => f.startsWith('tmp_'));
    files.forEach(f => fs.unlinkSync(path.join(uploadDir, f)));
  }
});
