// 打开用户管理原型：真实登录（JH-HEAD/admin）后直接跳到用户管理页
// 进程保持前台，浏览器窗口由用户手动关闭；关闭后本脚本自动退出
import { chromium } from 'playwright-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5175'
const TARGET = `${BASE}/system/user`

const browser = await chromium.launch({ headless: false, executablePath: EDGE })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 30000 }).catch(() => {})
await page.waitForTimeout(1000)
await page.goto(TARGET, { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(1000)
console.log('OPENED_URL=' + page.url())

// 保持窗口打开，用户手动关闭浏览器后脚本退出
await new Promise((resolve) => {
  browser.on('disconnected', resolve)
})
