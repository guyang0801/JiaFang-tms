// S6 逐屏对照取证：登录页（当前实现 = 冻结 tag prototype-approved-20261126-1329 同一 commit）
// 输出：MD文档/01-系统管理/00-登录页/测试/截图/*.png + stdout JSON 摘要
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const ROOT = 'C:/工作文件/15-天枢甲方TMS2026'
const OUT = path.join(ROOT, 'MD文档/01-系统管理/00-登录页/测试/截图')
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5173'
const SUF = process.argv[2] || ''
mkdirSync(OUT, { recursive: true })

const shots = []
const errors = []
const summary = { shots, pageerrors: errors, captcha: 'unknown' }

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
let peCount = 0
page.on('pageerror', (e) => { peCount += 1; errors.push(String(e).slice(0, 200)) })
const consoleErr = []
page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 160)) })

async function shot(name, note) {
  const p = path.join(OUT, name)
  await page.screenshot({ path: p, fullPage: true })
  shots.push({ file: p, note })
}

await page.goto(BASE + '/login', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await shot(`login-01-initial${SUF}.png`, '初始态：58/42 分栏 + 三字段 + 记住登录/忘记密码')

// 必填校验错误态：空表单直接提交
await page.click('button.login-submit-btn')
await page.waitForTimeout(700)
await shot(`login-02-validation${SUF}.png`, '必填校验错误态：空提交后三字段提示')

// 忘记密码提示态（先重载，避免上一态的校验红字串场）
await page.goto(BASE + '/login', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
await page.click('button.forgot-link')
await page.waitForTimeout(400)
await shot(`login-03-forgot${SUF}.png`, '忘记密码提示态：info 反馈文案')

const hasCaptcha = await page.locator('.captcha-field, button.captcha-trigger').count()
summary.captcha_field_on_5173 = hasCaptcha
await browser.close()

// 第二实例：显式打开滑块开关，取证安全验证弹层（5173 的 .env.local 关掉了它）
if (!hasCaptcha) {
  const child = spawn(process.execPath, [path.join(ROOT, 'tms-frontend/node_modules/vite/bin/vite.js'),
    '--port', '5174', '--strictPort'], {
    cwd: path.join(ROOT, 'tms-frontend'),
    env: { ...process.env, VITE_APP_CAPTCHA_ENABLE: 'true' },
    stdio: 'ignore',
    shell: false
  })
  const up = await waitPort('http://127.0.0.1:5174/login', 60000)
  if (!up) { summary.captcha = 'SECOND_SERVER_TIMEOUT' }
  else {
    const b2 = await chromium.launch({ headless: true, executablePath: EDGE })
    const c2 = await b2.newContext({ viewport: { width: 1440, height: 900 } })
    const p2 = await c2.newPage()
    p2.on('pageerror', (e) => { peCount += 1; errors.push('5174: ' + String(e).slice(0, 200)) })
    await p2.goto('http://127.0.0.1:5174/login', { waitUntil: 'networkidle' })
    await p2.waitForTimeout(600)
    const n = await p2.locator('button.captcha-trigger').count()
    summary.captcha_field_on_5174 = n
    if (n) {
      const file = path.join(OUT, `login-04-captcha${SUF}.png`)
      await p2.screenshot({ path: file, fullPage: true })
      shots.push({ file, note: '安全验证（滑块）弹层前置态：验证按钮可见' })
      await p2.click('button.captcha-trigger')
      await p2.waitForTimeout(1500)
      await p2.screenshot({ path: path.join(OUT, `login-05-captcha-pop${SUF}.png`), fullPage: false })
      shots.push({ file: path.join(OUT, `login-05-captcha-pop${SUF}.png`), note: '安全验证（滑块）弹层打开态' })
      summary.captcha = 'CAPTURED'
    } else {
      summary.captcha = 'FLAG_NOT_APPLIED'
    }
    await b2.close()
  }
  try { spawnSyncKill(child.pid) } catch (e) { summary.kill_error = String(e) }
}

summary.pageerror_count = peCount
summary.console_errors = consoleErr.slice(0, 10)
summary.shot_count = shots.length
console.log(JSON.stringify(summary, null, 2))

async function waitPort(url, timeoutMs) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url, { method: 'GET' })
      if (r.ok) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 800))
  }
  return false
}

function spawnSyncKill(pid) {
  if (!pid) return
  execFileSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' })
}
