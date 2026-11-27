import { chromium } from 'playwright-core'

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({ headless: true, executablePath: edge })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

const consoleLogs = []
const pageErrors = []
const apiRequests = []
page.on('console', (msg) => consoleLogs.push(`${msg.type()}: ${msg.text()}`))
page.on('pageerror', (err) => pageErrors.push(String(err)))
page.on('request', (req) => {
  if (req.url().includes('/admin-api/')) apiRequests.push(`${req.method()} ${req.url()}`)
})

await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle' })
await page.fill('input[autocomplete="organization"]', '芋道源码')
await page.fill('input[autocomplete="username"]', 'admin')
await page.fill('input[autocomplete="current-password"]', 'admin123')
await page.click('button:has-text("登录")')
await page.waitForTimeout(6000)

const bodyText = await page.locator('body').innerText()
const storage = await page.evaluate(() => ({ ...localStorage }))
console.log('URL=' + page.url())
console.log('API_REQUESTS=' + JSON.stringify(apiRequests))
console.log('PAGE_ERRORS=' + JSON.stringify(pageErrors))
console.log('CONSOLE_ERRORS=' + JSON.stringify(consoleLogs.filter((l) => l.startsWith('error'))))
console.log('LOGIN_ERROR_TEXT=' + bodyText.includes('登录失败'))
console.log('BODY=' + bodyText.slice(0, 400).replace(/\s+/g, ' '))
console.log('STORAGE_KEYS=' + JSON.stringify(Object.keys(storage)))

await page.screenshot({ path: 'c:/工作文件/15-天枢甲方TMS2026/.workbuddy/login-s5.png', fullPage: true })
await browser.close()
