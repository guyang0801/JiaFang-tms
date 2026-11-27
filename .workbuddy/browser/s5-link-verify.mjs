// S5 真链路验证 v2：截获页面自身请求头（Authorization/tenant-id）后复用调新端点
import { chromium } from 'playwright-core'
import path from 'node:path'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://127.0.0.1:5175'
const OUT = 'c:/工作文件/15-天枢甲方TMS2026/测试证据/用户管理'
const shot = path.join(OUT, 's5-link-verify.png')

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(800)

let captured = null
page.on('request', (req) => {
  if (!captured && req.url().includes('/admin-api/system/user/page')) {
    const h = req.headers()
    if (h['authorization']) captured = { authorization: h['authorization'], 'tenant-id': h['tenant-id'] || '1' }
  }
})

await page.goto(`${BASE}/system/user`, { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(1500)

if (!captured) {
  console.log('NO_AUTH_HEADER_CAPTURED')
  await browser.close()
  process.exit(1)
}

const results = await page.evaluate(async ({ headers }) => {
  const base = 'http://127.0.0.1:48080/admin-api'
  const get = async (url) => (await (await fetch(base + url, { headers })).json())
  const out = {}

  const pageResp = await get('/system/user/page?pageNo=1&pageSize=5')
  const row = pageResp?.data?.list?.[0]
  out.pageCode = pageResp?.code
  out.creatorSample = row?.creator ?? null
  out.expireSample = row?.expireTime ?? null
  out.lockSample = row?.lockStatus ?? null
  out.accountSample = row?.accountType ?? null

  const resetResp = await (await fetch(base + '/system/user/reset-password?id=333', { method: 'PUT', headers })).json()
  out.resetCode = resetResp?.code
  out.resetMsg = resetResp?.msg

  const unlock = await (await fetch(base + '/system/user/unlock?id=333', { method: 'PUT', headers })).json()
  out.unlockCode = unlock?.code

  const submit = await (await fetch(base + '/system/user/export-task', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageNo: 1, pageSize: 10 })
  })).json()
  out.exportSubmitCode = submit?.code
  out.exportTaskId = submit?.data?.id ?? null
  out.exportSubmitMsg = submit?.msg
  if (out.exportTaskId) {
    // 轮询任务状态直到成功/失败（最多 15s）
    let q = null
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 1000))
      q = await get(`/system/user/export-task/${out.exportTaskId}`)
      if (q?.data?.status !== '处理中') break
    }
    out.exportQueryCode = q?.code
    out.exportStatus = q?.data?.status
    out.exportSummary = q?.data?.summary
    const dl = await fetch(base + `/system/user/export-task/${out.exportTaskId}/download`, { headers })
    out.downloadHttp = dl.status
    out.downloadType = dl.headers.get('content-type') || ''
    const buf = await dl.arrayBuffer()
    out.downloadBytes = buf.byteLength
  }

  return out
}, { headers: captured })

console.log(JSON.stringify(results, null, 2))

const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
console.log('PAGE_HAS_CREATOR_COL=' + text.includes('操作人'))
console.log('PAGE_TEXT_SAMPLE=' + text.slice(0, 260))
await page.screenshot({ path: shot, fullPage: true })
await browser.close()
