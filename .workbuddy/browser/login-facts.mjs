// 客观事实采集：登录页几何/令牌/门槛/校验行为（供逐屏对照清单「核对」列引用）
import { chromium } from 'playwright-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = process.argv[2] || 'http://127.0.0.1:5173/login'
const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)

const facts = await page.evaluate(() => {
  const frame = document.querySelector('.login-frame')
  const cs = frame ? getComputedStyle(frame) : null
  const rect = frame ? frame.getBoundingClientRect() : null
  const left = document.querySelector('.login-brand')
  const right = document.querySelector('.login-form-panel')
  return {
    gridTemplateColumns: cs ? cs.gridTemplateColumns : null,
    frameWidth: rect ? Math.round(rect.width) : null,
    leftWidth: left ? Math.round(left.getBoundingClientRect().width) : null,
    rightWidth: right ? Math.round(right.getBoundingClientRect().width) : null,
    leftRatio: left && rect ? +(left.getBoundingClientRect().width / rect.width).toFixed(4) : null,
    tokens: [...document.querySelectorAll('[data-token]')].map((e) => e.getAttribute('data-token')),
    gates: [...document.querySelectorAll('[data-gate]')].map((e) => e.getAttribute('data-gate')),
    labels: [...document.querySelectorAll('.field-label')].map((e) => e.textContent.trim()),
    inputs: [...document.querySelectorAll('input')].map((e) => ({
      type: e.type, ph: e.placeholder, ac: e.autocomplete
    })),
    submitText: (document.querySelector('button.login-submit-btn') || {}).textContent?.trim() || '',
    captchaField: !!document.querySelector('.captcha-field'),
    captchaText: (document.querySelector('.captcha-trigger') || {}).textContent?.trim() || '',
    note: (document.querySelector('.form-note') || {}).textContent?.trim() || '',
    foot: (document.querySelector('.page-foot') || {}).textContent?.trim() || '',
    title: (document.querySelector('.form-title') || {}).textContent?.trim() || '',
    docTitle: document.title
  }
})

// 空表单提交：记录是否出现 EP 校验错误、是否发出请求、反馈文案
const reqs = []
page.on('request', (r) => { if (r.url().includes('/admin-api/')) reqs.push(r.url()) })
await page.click('button.login-submit-btn')
await page.waitForTimeout(1600)
facts.afterEmptySubmit = await page.evaluate(() => ({
  epErrors: [...document.querySelectorAll('.el-form-item__error')].map((e) => e.textContent.trim()),
  feedback: (document.querySelector('.feedback') || {}).textContent?.trim() || '',
  toast: [...document.querySelectorAll('.el-message, .el-notification')].map((e) => e.textContent.trim())
}))
facts.requestsAfterEmptySubmit = reqs
console.log(JSON.stringify(facts, null, 2))
await browser.close()
