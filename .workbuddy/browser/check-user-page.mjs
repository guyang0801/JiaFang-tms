// 快速自检：登录后打开用户管理页，截图并输出 URL/表单错误
import { chromium } from 'playwright-core'
import path from 'node:path'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5175'
const TARGET = `${BASE}/system/user`
const OUT = 'c:/工作文件/15-天枢甲方TMS2026/测试证据/用户管理'
const shot = path.join(OUT, 'open-check.png')

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const errs = []
page.on('pageerror', (e) => errs.push('PAGEERROR: ' + String(e).slice(0, 200)))
page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 200)) })

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(800)
await page.goto(TARGET, { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(1000)
const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)
console.log('URL=' + page.url())
console.log('TEXT=' + text)
console.log('ERRORS=' + JSON.stringify(errs))
await page.screenshot({ path: shot, fullPage: true })
await browser.close()
