// 快速截图：租户管理 + 用户管理 两页布局对比
import { chromium } from 'playwright-core'
import path from 'node:path'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5175'
const OUT = 'c:/工作文件/15-天枢甲方TMS2026/测试证据/用户管理'

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(800)

for (const [name, url] of [
  ['tenant.png', `${BASE}/system/tenant/list`],
  ['user.png', `${BASE}/system/user`]
]) {
  await page.goto(url, { waitUntil: 'networkidle' }).catch(() => {})
  await page.waitForTimeout(1000)
  await page.screenshot({ path: path.join(OUT, name), fullPage: true })
  const rect = await page.evaluate(() => {
    const el = document.querySelector('.app-container') || document.body
    const r = el.getBoundingClientRect()
    return { w: r.width, h: r.height, left: r.left, right: r.right }
  })
  console.log(name, 'container=', JSON.stringify(rect))
}
await browser.close()
