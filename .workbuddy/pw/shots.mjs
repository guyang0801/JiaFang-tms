import { chromium } from 'playwright-core';
import fs from 'node:fs';

const outDir = '测试证据/登录页';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForTimeout(800);
await page.screenshot({ path: `${outDir}/01-登录主视图.png` });

await page.click('.forgot-link');
await page.waitForTimeout(700);
await page.screenshot({ path: `${outDir}/02-忘记密码重置视图.png` });

await browser.close();
console.log('shots done:', fs.readdirSync(outDir).join(', '));
