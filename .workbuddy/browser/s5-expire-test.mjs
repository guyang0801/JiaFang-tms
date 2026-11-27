import { chromium } from 'playwright-core'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5175'
const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const page = await (await browser.newContext()).newPage()
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 20000 }).catch(() => {})
let captured = null
page.on('request', (req) => {
  if (!captured && req.url().includes('/admin-api/system/user/page')) {
    const h = req.headers()
    if (h['authorization']) captured = { authorization: h['authorization'], 'tenant-id': h['tenant-id'] || '1' }
  }
})
await page.goto(`${BASE}/system/user`, { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(1500)
const out = await page.evaluate(async ({ headers }) => {
  const base = 'http://127.0.0.1:48080/admin-api'
  // 启用过期账号（315: expire_time=2020-01-01, 停用态）→ 应被拦截
  const r1 = await (await fetch(base + '/system/user/update-status', {
    method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 315, status: 0 })
  })).json()
  return { enableExpiredCode: r1?.code, enableExpiredMsg: r1?.msg }
}, { headers: captured })
console.log(JSON.stringify(out))
await browser.close()
