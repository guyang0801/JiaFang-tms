// 忘记密码（短信自助重置）端到端冒烟：真实浏览器 + 真实租户/手机号
// 只验证「发码成功」与「错误验证码被拒」，不提交正确验证码（避免改掉真实账号密码）
import { chromium } from 'playwright-core'
import path from 'node:path'

const ROOT = 'C:/工作文件/15-天枢甲方TMS2026'
const OUT = path.join(ROOT, 'MD文档/01-系统管理/00-登录页/测试/截图')
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const TENANT = '芋道源码'
const MOBILE = '19021719925'

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
await page.goto('http://127.0.0.1:5173/login?reset=1', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)

const tokens = await page.$$eval('[data-token]', (els) => els.map((e) => e.getAttribute('data-token')))
const gates = await page.$$eval('[data-gate]', (els) => els.map((e) => e.getAttribute('data-gate')))
const title = await page.title()
const visibleTitle = await page.locator('.form-title:visible').innerText()
await page.screenshot({ path: path.join(OUT, 'login-06-reset-initial-current.png'), fullPage: true })

const reqs = []
page.on('request', (r) => { if (r.url().includes('/admin-api/')) reqs.push(r.url()) })
const apiBodies = []
page.on('response', async (r) => {
  const u = r.url()
  if (!/send-sms-code|reset-password|get-id-by-name/.test(u)) return
  let body = ''
  try { body = (await r.text()).slice(0, 300) } catch {}
  apiBodies.push({ url: u.split('/admin-api')[1], status: r.status(), body })
})
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)) })

// 空提交 → 字段级校验，不应发请求
await page.click('[data-gate="resetSubmit"] button')
await page.waitForTimeout(1000)
const errTexts = await page.$$eval('.el-form-item__error', (els) => els.map((e) => e.textContent.trim()))
const reqsAfterEmptySubmit = [...reqs]
await page.screenshot({ path: path.join(OUT, 'login-07-reset-validation-current.png'), fullPage: true })

if (process.argv.includes('--shots-only')) {
  console.log(JSON.stringify({ title, visibleTitle, tokens, gates, validationErrors: errTexts, pageerrors: errors }, null, 2))
  await browser.close()
  process.exit(0)
}

// 发码：真实租户 + 真实绑定手机号
reqs.length = 0
await page.fill('input[autocomplete="organization"]:visible', TENANT)
await page.fill('input[autocomplete="tel"]', MOBILE)
await page.click('.code-btn')
await page.waitForTimeout(3000)
const smsFeedback = (await page.locator('.feedback:visible').count())
  ? (await page.locator('.feedback:visible').first().innerText()).trim()
  : ''
const countdownText = (await page.locator('.code-btn').innerText()).trim()
const reqsAfterSms = [...reqs]
await page.screenshot({ path: path.join(OUT, 'login-08-reset-sms-sent-current.png'), fullPage: true })

// 错误验证码提交 → 应被后端拒绝且不改密码
reqs.length = 0
await page.fill('input[autocomplete="one-time-code"]', '000000')
await page.fill('input[autocomplete="new-password"] >> nth=0', 'Test@12345')
await page.fill('input[autocomplete="new-password"] >> nth=1', 'Test@12345')
await page.click('[data-gate="resetSubmit"] button')
await page.waitForTimeout(2500)
const submitFeedback = (await page.locator('.feedback:visible').count())
  ? (await page.locator('.feedback:visible').first().innerText()).trim()
  : ''
const reqsAfterSubmit = [...reqs]
await page.screenshot({ path: path.join(OUT, 'login-09-reset-wrong-code-current.png'), fullPage: true })

console.log(JSON.stringify({
  title, visibleTitle, tokens, gates,
  validationErrors: errTexts,
  requestsAfterEmptySubmit: reqsAfterEmptySubmit,
  smsFeedback, countdownText, requestsAfterSms: reqsAfterSms,
  submitFeedback, requestsAfterSubmit: reqsAfterSubmit,
  apiBodies,
  pageerrors: errors
}, null, 2))
await browser.close()
