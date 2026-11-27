// 调试：租户新增抽屉空提交后，逐项打印表单项校验态，定位套餐字段缺校验提示的原因
import { chromium } from 'playwright-core'

const BASE = 'http://127.0.0.1:5175'
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle', timeout: 30000 })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForTimeout(4000)
await page.goto(`${BASE}/system/tenant/list`, { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForTimeout(2000)
await page.click('button:has-text("新增租户")')
await page.waitForTimeout(1200)

// 套餐字段的 DOM 结构
const pkgHtml = await page.evaluate(() => {
  const field = document.querySelector('[data-token="packageId"]')
  if (!field) return 'NOT FOUND data-token=packageId'
  const item = field.closest('.el-form-item')
  return item ? item.outerHTML.slice(0, 1500) : 'no .el-form-item ancestor: ' + field.outerHTML.slice(0, 500)
})
console.log('=== packageId form-item HTML ===')
console.log(pkgHtml)

// 空提交
await page.click('button:has-text("确 定")')
await page.waitForTimeout(2500)

const after = await page.evaluate(() => {
  const items = [...document.querySelectorAll('.el-drawer .el-form-item')]
  return items.map((it) => ({
    prop: it.getAttribute('prop') || it.querySelector('[class*="form-field"]')?.getAttribute('data-token') || '?',
    hasError: !!it.querySelector('.el-form-item__error'),
    errorText: it.querySelector('.el-form-item__error')?.textContent || '',
    isErrorClass: it.className.includes('is-error')
  }))
})
console.log('=== after submit form items ===')
console.log(JSON.stringify(after, null, 2))
await page.screenshot({ path: '测试证据/租户管理/debug-package-validate.png', fullPage: false })
await browser.close()
