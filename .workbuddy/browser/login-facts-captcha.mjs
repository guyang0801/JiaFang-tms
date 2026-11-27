// 5174 实例（显式 VITE_APP_CAPTCHA_ENABLE=true）下的令牌/字段事实，用于对照清单核对列
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import path from 'node:path'

const ROOT = 'C:/工作文件/15-天枢甲方TMS2026'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'

const child = spawn(process.execPath, [path.join(ROOT, 'tms-frontend/node_modules/vite/bin/vite.js'),
  '--port', '5174', '--strictPort'], {
  cwd: path.join(ROOT, 'tms-frontend'),
  env: { ...process.env, VITE_APP_CAPTCHA_ENABLE: 'true' },
  stdio: 'ignore',
  shell: false
})
const up = await wait('http://127.0.0.1:5174/login', 60000)
const out = { server: up ? 'up' : 'timeout' }
if (up) {
  const b = await chromium.launch({ headless: true, executablePath: EDGE })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto('http://127.0.0.1:5174/login', { waitUntil: 'networkidle' })
  await p.waitForTimeout(500)
  out.facts = await p.evaluate(() => ({
    tokens: [...document.querySelectorAll('[data-token]')].map((e) => e.getAttribute('data-token')),
    gates: [...document.querySelectorAll('[data-gate]')].map((e) => e.getAttribute('data-gate')),
    labels: [...document.querySelectorAll('.field-label')].map((e) => e.textContent.trim()),
    captchaText: (document.querySelector('.captcha-trigger') || {}).textContent?.trim() || ''
  }))
  await p.click('button.captcha-trigger')
  await p.waitForTimeout(1200)
  out.popup = await p.evaluate(() => {
    const el = document.querySelector('.verifybox, .verify-img-panel, [class*="verify"]')
    return { visible: !!el, text: (el ? el.textContent : '').replace(/\s+/g, ' ').trim().slice(0, 80) }
  })
  await b.close()
}
try { execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }) } catch {}
console.log(JSON.stringify(out, null, 2))

async function wait(url, ms) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(url); if (r.ok) return true } catch {}
    await new Promise((r) => setTimeout(r, 800))
  }
  return false
}
