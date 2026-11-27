import { chromium } from 'playwright-core'

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({ headless: true, executablePath: edge })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

const events = []
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') events.push(`CONSOLE ${msg.type()}: ${msg.text()}`)
})
page.on('pageerror', (err) => events.push(`PAGEERROR: ${String(err)}`))
page.on('response', async (res) => {
  const url = res.url()
  if (url.includes('/admin-api/')) {
    let body = ''
    try {
      body = (await res.text()).slice(0, 500)
    } catch {}
    events.push(`RESP ${res.status()} ${res.request().method()} ${url} :: ${body}`)
  }
})

await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle' })
await page.fill('input[autocomplete="organization"]', '芋道源码')
await page.fill('input[autocomplete="username"]', 'admin')
await page.fill('input[autocomplete="current-password"]', 'admin123')
await page.click('button:has-text("登录")')
await page.waitForTimeout(12000)
console.log('URL_AFTER_LOGIN=' + page.url())
console.log('EVENTS=' + JSON.stringify(events, null, 2))

await page.goto('http://127.0.0.1:5173/index', { waitUntil: 'networkidle' }).catch((e) => console.log('GOTO_INDEX_ERR=' + e.message))
await page.waitForTimeout(5000)
console.log('URL_AFTER_INDEX=' + page.url())
const body = await page.locator('body').innerText()
console.log('BODY_AFTER_INDEX=' + body.slice(0, 300).replace(/\s+/g, ' '))
await page.screenshot({ path: 'c:/工作文件/15-天枢甲方TMS2026/.workbuddy/login-s5-2.png', fullPage: true })
await browser.close()
