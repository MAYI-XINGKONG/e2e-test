import { Page, APIRequestContext } from '@playwright/test';
import CryptoJS from 'crypto-js';
import JSEncrypt from 'jsencrypt';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const AUTH_DIR = path.resolve(__dirname, '../playwright/.auth');
const AUTH_FILE = path.join(AUTH_DIR, 'admin.json');

// 与前端 .env.development 中 VITE_APP_RSA_PUBLIC_KEY 一致
const RSA_PUBLIC_KEY =
  'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDvEDuRIOM3oZPWj9Ukoc5pQklR4PFH6/clnjeFqjDLIgDyQvjxhgqAZQA+E9eD6qu6FsXPmK8djcL+nh3cFHz4pX473jDvO3Sve+8yL3VRQ0n2pRgQ2a01MJsy+WwTZCBYWf0VnLRIvANUoWQgy9vz94q7Va44dg7A1/3ICf+xAwIDAQAB';

// 前端 clientId
const CLIENT_ID = 'e5cd7e4891bf95d1d19206ce24a7b32e';

// ==================== 加密工具函数 (与前端 crypto.ts + jsencrypt.ts 一致) ====================

/** 随机生成 32 位 AES 密钥 */
function generateAesKey(): CryptoJS.lib.WordArray {
  const randomHex = crypto.randomBytes(32).toString('hex').slice(0, 32);
  return CryptoJS.enc.Utf8.parse(randomHex);
}

/** WordArray → Base64 */
function encryptBase64(key: CryptoJS.lib.WordArray): string {
  return CryptoJS.enc.Base64.stringify(key);
}

/** AES-ECB/PKCS7 加密 */
function encryptWithAes(plaintext: string, aesKey: CryptoJS.lib.WordArray): string {
  return CryptoJS.AES.encrypt(plaintext, aesKey, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7,
  }).toString();
}

/** RSA 公钥加密 */
function rsaEncrypt(plaintext: string): string {
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(RSA_PUBLIC_KEY);
  const result = encryptor.encrypt(plaintext);
  if (!result) {
    throw new Error('RSA 加密失败，请检查公钥是否正确');
  }
  return result;
}

/**
 * 构建加密登录请求体和请求头
 * 完全复现前端 request.ts 拦截器的加密逻辑:
 *   1. 随机生成 AES 密钥
 *   2. RSA 加密 AES 密钥 → encrypt-key 请求头
 *   3. AES-ECB/PKCS7 加密请求体
 */
function buildEncryptedLoginPayload(loginData: Record<string, any>): {
  encryptedBody: string;
  encryptKeyHeader: string;
} {
  const aesKey = generateAesKey();
  const base64AesKey = encryptBase64(aesKey);
  const encryptKeyHeader = rsaEncrypt(base64AesKey);
  const encryptedBody = encryptWithAes(JSON.stringify(loginData), aesKey);
  return { encryptedBody, encryptKeyHeader };
}

export interface LoginOptions {
  username?: string;
  password?: string;
  baseUrl?: string;
  apiBaseUrl?: string;
}

/**
 * 全局登录工具：通过 API 登录获取 token，注入 localStorage 后保存 storageState
 * 支持验证码自动关闭场景 (captchaEnabled=false) 和需要手动处理验证码场景
 */
export async function loginAndSaveState(
  request: APIRequestContext,
  options: LoginOptions = {}
): Promise<void> {
  const username = options.username || process.env.ADMIN_USERNAME || 'admin';
  const password = options.password || process.env.ADMIN_PASSWORD || 'admin123';
  const apiBaseUrl = options.apiBaseUrl || process.env.API_BASE_URL || 'http://localhost:8080';
  const baseUrl = options.baseUrl || process.env.BASE_URL || 'http://localhost:80';

  // 1. 先获取验证码信息 (确定 captchaEnabled 状态)
  let captchaEnabled = false;
  let uuid = '';

  try {
    const codeResp = await request.get(`${apiBaseUrl}/auth/code`, {
      headers: { isToken: 'false' },
    });
    if (codeResp.ok()) {
      const codeData = await codeResp.json();
      captchaEnabled = codeData.data?.captchaEnabled ?? false;
      uuid = codeData.data?.uuid ?? '';
    }
  } catch {
    // 验证码接口不可用时跳过
  }

  // 2. 如果验证码开启，需要通过页面登录
  if (captchaEnabled) {
    throw new Error(
      '验证码已开启，请先在后端关闭验证码 (captchaEnabled=false) 或使用 pageLogin 通过浏览器登录'
    );
  }

  // 3. 构建登录请求体
  const loginPayload = {
    username,
    password,
    clientId: CLIENT_ID,
    grantType: 'password',
    code: '',
    uuid,
  };

  // 4. 加密: RSA( Base64(AES密钥) ) → header, AES-ECB-PKCS7( body ) → body
  const { encryptedBody, encryptKeyHeader } = buildEncryptedLoginPayload(loginPayload);

  const loginResp = await request.post(`${apiBaseUrl}/auth/login`, {
    headers: {
      'Content-Type': 'application/json',
      isToken: 'false',
      isEncrypt: 'true',
      'encrypt-key': encryptKeyHeader,
      clientid: CLIENT_ID,
    },
    data: encryptedBody,
  });

  if (!loginResp.ok()) {
    const body = await loginResp.text();
    throw new Error(`登录失败: ${loginResp.status()} ${body}`);
  }

  const loginData = await loginResp.json();
  console.log('登录成功:', loginData)
  const token = loginData.data?.access_token || loginData.data?.token || '';

  if (!token) {
    throw new Error(`登录返回中未找到 token: ${JSON.stringify(loginData)}`);
  }

  // 4. 获取用户信息
  const infoResp = await request.get(`${apiBaseUrl}/system/user/getInfo`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const userInfo = infoResp.ok() ? await infoResp.json() : {};

  // 5. 构建 storageState
  const storageState = {
    cookies: [],
    origins: [
      {
        origin: baseUrl,
        localStorage: [
          { name: 'Admin-Token', value: token },
          { name: 'Admin-Expires', value: String(Date.now() + 24 * 60 * 60 * 1000) },
        ],
      },
    ],
  };

  // 6. 写入文件
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(AUTH_FILE, JSON.stringify(storageState, null, 2));
}

/**
 * 通过浏览器页面登录 (支持验证码场景)
 */
export async function loginViaPage(page: Page, options: LoginOptions = {}): Promise<void> {
  const username = options.username || process.env.ADMIN_USERNAME || 'admin';
  const password = options.password || process.env.ADMIN_PASSWORD || 'admin123';
  const baseUrl = options.baseUrl || process.env.BASE_URL || 'http://localhost:80';

  await page.goto(baseUrl + '/login');
  await page.waitForLoadState('networkidle');

  // 填写用户名密码
  const usernameInput = page.locator('.el-form').getByPlaceholder(/用户名|账号|Username/i).first();
  const passwordInput = page.locator('.el-form').getByPlaceholder(/密码|Password/i).first();

  await usernameInput.fill(username);
  await passwordInput.fill(password);

  // 如果有验证码输入框，等待用户手动输入或跳过
  const codeInput = page.locator('.el-form').getByPlaceholder(/验证码|code/i);
  if (await codeInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    // 验证码开启时，尝试自动识别或提示
    console.warn('检测到验证码，请在 30 秒内手动输入...');
    await page.waitForTimeout(30000);
  }

  // 点击登录
  await page.locator('.el-form .el-button--primary').first().click();

  // 等待跳转到首页
  await page.waitForURL(/\/(index|$)/, { timeout: 30000 });

  // 保存 storageState
  const authDir = path.resolve(__dirname, '../playwright/.auth');
  fs.mkdirSync(authDir, { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
}

/**
 * 检查登录缓存是否有效
 */
export function isAuthValid(): boolean {
  if (!fs.existsSync(AUTH_FILE)) return false;
  try {
    const state = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8'));
    const tokenEntry = state.origins?.[0]?.localStorage?.find(
      (e: any) => e.name === 'Admin-Expires'
    );
    if (!tokenEntry) return false;
    return Number(tokenEntry.value) > Date.now();
  } catch {
    return false;
  }
}

/**
 * 在导航前将 storageState 中的 token 注入到页面 localStorage
 *
 * 使用 page.addInitScript() 而非 page.evaluate()，原因:
 *   - page.evaluate() 在当前页面上下文执行，初始为 about:blank 域
 *   - localStorage 按域隔离，about:blank 上写入不影响 localhost:80
 *   - addInitScript 在每次导航的目标页面脚本执行前注入，保证写入正确域
 */
export async function ensureAuthToken(page: Page): Promise<void> {
  if (!fs.existsSync(AUTH_FILE)) return;
  try {
    const state = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8'));
    const items = state.origins?.[0]?.localStorage || [];
    const token = items.find((e: any) => e.name === 'Admin-Token');
    const expires = items.find((e: any) => e.name === 'Admin-Expires');

    if (!token?.value) return;
    if (expires?.value && Number(expires.value) < Date.now()) return;

    const tokenValue = token.value;
    const expiresValue = expires?.value || '';

    // addInitScript 在目标页面的 <script> 执行前注入
    // 每个测试创建新 page，不会累积
    await page.addInitScript({
      content: `
        localStorage.setItem('Admin-Token', ${JSON.stringify(tokenValue)});
        localStorage.setItem('Admin-Expires', ${JSON.stringify(expiresValue)});
      `,
    });
  } catch {
    // storageState 文件读取失败时跳过
  }
}
