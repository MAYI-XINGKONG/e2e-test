import { test as base, Page } from '@playwright/test';
import { ElementHelper } from '../helpers/element-helper';

/**
 * 扩展 Playwright test，注入 ElementHelper
 * 用法: import { test, expect } from '@fixtures/test';
 */
export const test = base.extend<{ el: ElementHelper }>({
  el: async ({ page }, use) => {
    await use(new ElementHelper(page));
  },
});

export { expect } from '@playwright/test';
