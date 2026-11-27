import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const reqs = [];
const pageErrors = [];
page.on('request', (r) => { if (r.url().includes('/admin-api/')) reqs.push(r.method() + ' ' + r.url().replace('http://127.0.0.1:48080', '')); });
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle', timeout: 30000 });
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD');
await page.fill('input[placeholder="请输入账号"]', 'admin');
await page.fill('input[placeholder="请输入密码"]', 'admin123');
await page.click('button.login-submit-btn');
await page.waitForTimeout(4500);

const url = page.url();
await page.screenshot({ path: '测试证据/登录页/03-编码登录结果.png' });
console.log(JSON.stringify({ finalUrl: url, requests: reqs, pageErrors }, null, 2));
await browser.close();
