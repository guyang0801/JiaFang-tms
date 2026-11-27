// 租户管理 S6 登录取证：真实浏览器登录（JH-HEAD/admin/admin123），保存 storageState 供 L3 门禁复用
// 输出：.workbuddy/pw/tenant-s6-storage-state.json + stdout JSON 摘要
import { chromium } from 'playwright-core'

const BASE = 'http://127.0.0.1:5175'
const OUT = 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/tenant-s6-storage-state.json'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const reqs = []
const pageErrors = []
page.on('request', (r) => {
  if (r.url().includes('/admin-api/')) reqs.push(r.method() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, ''))
})
page.on('pageerror', (e) => pageErrors.push(String(e)))

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 30000 })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForTimeout(4500)

const finalUrl = page.url()
const loggedIn = !finalUrl.includes('/login')
if (loggedIn) {
  await page.context().storageState({ path: OUT })
  // 登录态下顺带验证租户列表真实加载（契约核心 API 断言素材）
  reqs.length = 0
  await page.goto(`${BASE}/system/tenant/list`, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForTimeout(1500)
}

console.log(JSON.stringify({ finalUrl, loggedIn, pageRequests: reqs, pageErrors }, null, 2))
await browser.close()
