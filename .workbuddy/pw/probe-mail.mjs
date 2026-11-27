// probe-mail.mjs — 邮箱账号页网络诊断
import { createRequire } from 'node:module'
const require = createRequire('C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/node_modules/')
const { chromium } = require('playwright-core')

const FRONT = 'http://localhost:80'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 150)))
page.on('response', (r) => {
  if (r.url().includes('/admin-api/')) {
    console.log('[api]', r.status(), r.url().replace(FRONT, '').slice(0, 120))
  }
})

await page.goto(FRONT + '/login', { waitUntil: 'networkidle', timeout: 30000 })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForTimeout(4000)
await page.goto(FRONT + '/system/messages/mail/mail-account', { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForTimeout(3000)
await page.screenshot({ path: 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/mail-probe.png' })
console.log('[done]')
await browser.close()
