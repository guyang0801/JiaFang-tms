// probe-notice.mjs — 打开通知公告页截图，确认路由/按钮/抽屉状态
import { createRequire } from 'node:module'
const require = createRequire('C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/node_modules/')
const { chromium } = require('playwright-core')

const FRONT = 'http://localhost:80'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 200)))

await page.goto(FRONT + '/login', { waitUntil: 'networkidle', timeout: 30000 })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForTimeout(4000)
console.log('[after login]', page.url())

await page.goto(FRONT + '/system/messages/notice', { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForTimeout(2500)
console.log('[after goto]', page.url())
console.log('[title]', await page.title())
const gates = await page.$$eval('[data-gate]', (els) => els.map((e) => e.getAttribute('data-gate')))
console.log('[data-gate list]', JSON.stringify(gates))
const createBtn = await page.$('[data-gate="noticeCreate"]')
console.log('[noticeCreate btn]', createBtn ? 'FOUND' : 'MISSING')
if (createBtn) {
  console.log('[btn html]', (await createBtn.evaluate((el) => el.outerHTML)).slice(0, 300))
  await createBtn.click()
  await page.waitForTimeout(3000)
  const overlays = await page.$$eval('.el-overlay', (els) =>
    els.map((o) => ({ display: o.style.display, hasDrawer: !!o.querySelector('.el-drawer') }))
  )
  console.log('[overlays]', JSON.stringify(overlays, null, 1))
  const anyDrawer = await page.$$eval('.el-drawer', (els) => els.map((d) => d.querySelector('.el-drawer__header')?.textContent?.trim()))
  console.log('[drawer titles]', JSON.stringify(anyDrawer))
}
await page.screenshot({ path: 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/notice-probe.png', fullPage: false })
console.log('[screenshot saved]')
await browser.close()
