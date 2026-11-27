// 租户管理 S3 原型取证：mock 模式（5175，若未启动则拉起），登录后逐屏截图
// 输出：测试证据/租户管理/*.png + stdout JSON 摘要
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const ROOT = 'C:/工作文件/15-天枢甲方TMS2026'
const FE = path.join(ROOT, 'tms-frontend')
const OUT = path.join(ROOT, '测试证据/租户管理')
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 5175
const BASE = `http://127.0.0.1:${PORT}`
mkdirSync(OUT, { recursive: true })

const summary = { shots: [], pageerrors: [], consoleerrors: [], mock: null }

const waitPort = async (url, timeout = 90000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 1000))
  }
  return false
}

let child = null
const up = await waitPort(`${BASE}/login`, 3000)
if (!up) {
  child = spawn(
    process.execPath,
    [path.join(FE, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'],
    {
      cwd: FE,
      env: {
        ...process.env,
        VITE_MOCK: 'true',
        VITE_APP_CAPTCHA_ENABLE: 'false',
        VITE_OPEN: 'false',
        VITE_DEV: 'true'
      },
      stdio: 'ignore',
      shell: false
    }
  )
  if (!(await waitPort(`${BASE}/login`))) {
    summary.error = 'DEV_SERVER_TIMEOUT'
    console.log(JSON.stringify(summary, null, 2))
    child.kill()
    process.exit(1)
  }
}

const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
page.on('pageerror', (e) => summary.pageerrors.push(String(e).slice(0, 240)))
page.on('console', (m) => {
  const t = m.text()
  if (m.type() === 'error' && !t.includes('菜单路由')) summary.consoleerrors.push(t.slice(0, 200))
})

const shot = async (name, note) => {
  const file = path.join(OUT, name)
  await page.screenshot({ path: file, fullPage: true })
  summary.shots.push({ file, note })
}

// 1. 登录（真实后端：分公司编码 JH-HEAD）
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForURL((u) => !String(u).includes('/login'), { timeout: 30000 }).catch(() => {})
await page.waitForTimeout(1500)
summary.after_login = page.url()

// 2. 租户管理列表（芋道菜单路由：/system/tenant/list）
await page.goto(`${BASE}/system/tenant/list`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
summary.table_rows = await page.locator('.tn-table .el-table__body tr').count()
await shot('01-list.png', '租户列表：查询区 + 工具条 + 表格 + 六段分页')

// 3. 高级搜索
await page.click('text=高级搜索')
await page.waitForTimeout(700)
await shot('02-advanced.png', '高级搜索抽屉：契约 in_search 七字段')
await page.keyboard.press('Escape')
await page.waitForTimeout(400)

// 4. 列设置
await page.click('text=列设置')
await page.waitForTimeout(700)
await shot('03-columns.png', '列设置抽屉：业务列勾选显隐，锁定列不参与')
await page.keyboard.press('Escape')
await page.waitForTimeout(400)

// 5. 新增抽屉
await page.click('.tenant-toolbar >> text=新增租户')
await page.waitForTimeout(800)
await shot('04-form-create.png', '新增租户抽屉：基本信息 + 租户配置两组，必填星号由 rules 渲染')

// 6. 空提交校验（必填拦截 + 零业务请求）
const before = await page.evaluate(() => (window.__mockServed__ || []).length)
await page.click('.el-drawer__footer >> text=确 定')
await page.waitForTimeout(900)
const after = await page.evaluate(() => (window.__mockServed__ || []).length)
summary.empty_submit_mock_delta = after - before
summary.form_errors = await page.locator('.el-form-item__error').count()
await shot('05-form-validation.png', '空提交：字段级必填提示，未触发 create 请求')
await page.keyboard.press('Escape')
await page.waitForTimeout(300)
// 脏检查二次确认（表单已填写？未填写则不弹）
const dirtyDialog = await page.locator('.el-dialog__title', { hasText: '放弃未保存的修改' }).count()
summary.dirty_dialog_after_empty_escape = dirtyDialog
if (dirtyDialog) {
  await page.click('.el-dialog__footer >> text=放弃修改')
  await page.waitForTimeout(400)
}

// 7. 详情抽屉（点租户名称进入，木有「详情」按钮）
await page.locator('.tn-table .el-table__body tr').nth(1).locator('a.tn-link').click()
await page.waitForTimeout(800)
await shot('06-detail.png', '租户详情抽屉：10 字段 + 操作记录时间线')
await page.keyboard.press('Escape')
await page.waitForTimeout(400)

// 8. 停用二次确认
await page
  .locator('.tn-table .el-table__body tr')
  .nth(1)
  .locator('button')
  .filter({ hasText: /^(停用|启用)$/ })
  .click()
await page.waitForTimeout(700)
await shot('07-confirm-toggle.png', '停用二次确认：写明全部账号立即无法登录')
await page.keyboard.press('Escape')
await page.waitForTimeout(300)

// 9. 导入与任务中心
await page.click('.tenant-toolbar >> text=导入')
await page.waitForTimeout(800)
await shot('08-import.png', '导入抽屉：语义说明/填写要求/校验规则/模板/上传/操作六段')
await page.click('.import-tab >> text=任务中心')
await page.waitForTimeout(400)
await shot('09-task-center.png', '任务中心 Tab：空态')

// 10. 导出走任务中心
await page.keyboard.press('Escape')
await page.waitForTimeout(400)
await page.click('.tenant-toolbar >> text=导出')
await page.waitForTimeout(600)
await page.click('.el-dialog__footer >> text=确 定')
await page.waitForTimeout(1400)
await shot('10-export-task.png', '导出：二次确认后任务中心异步任务，无同步下载')

summary.mock = await page.evaluate(() => {
  const served = window.__mockServed__ || []
  return { count: served.length, ids: [...new Set(served.map((s) => s.id))] }
})

await browser.close()
if (child) child.kill()
console.log(JSON.stringify(summary, null, 2))
