// walk-s6.mjs — 消息中心 S6 十页逐屏走查（真实登录 + 逐页截图 + 宽松断言 + pageerror 记录 + 3 个抽屉交互抽查）
// 用法：node walk-s6.mjs
// 输出：.workbuddy/pw/screenshot-S6/*.png + .workbuddy/walk-s6-report.json
import { createRequire } from 'node:module'
import fs from 'node:fs'
const require = createRequire('C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/node_modules/')
const { chromium } = require('playwright-core')

const FRONT = 'http://localhost:80'
const OUT = 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/screenshot-S6/'
fs.mkdirSync(OUT, { recursive: true })

const PAGES = [
  // 实际注册路由为 /user/notify-message（remaining.ts /user 子路由 hidden 静态路由）；
  // 清单登记的 /system/notify-message 实测 404，属文档口径差异（记入逐屏清单 §2）
  { key: '01-我的站内信', name: '我的站内信', route: '/user/notify-message', api: '/system/notify-message/my-page',
    searchGate: 'mySearch', gates: ['mySearch', 'myAdvanced', 'myColumns', 'myRead', 'myReadAll', 'myDelete', 'myDetail'],
    interact: { action: '点消息内容超链接开详情抽屉', clickSel: '[data-gate="myDetail"]', assertSel: '.el-drawer:visible', shot: '01-我的站内信-详情抽屉.png' } },
  { key: '02-消息记录', name: '消息记录', route: '/system/messages/notify/notify-message', api: '/system/notify-message/page',
    searchGate: 'recSearch', gates: ['recSearch', 'recAdvanced', 'recColumns', 'recDetail', 'recResend', 'recDelete', 'recExport'] },
  { key: '03-模板管理', name: '模板管理', route: '/system/messages/notify/notify-template', api: '/system/notify-template/page',
    searchGate: 'tplSearch', gates: ['tplSearch', 'tplAdvanced', 'tplColumns', 'tplCreate', 'tplUpdate', 'tplToggle', 'tplDelete', 'tplSend'],
    interact: { action: '点测试发送开抽屉', clickSel: '[data-gate="tplSend"]', assertSel: '.el-drawer:visible', shot: '03-模板管理-测试发送抽屉.png' } },
  { key: '04-通知公告', name: '通知公告', route: '/system/messages/notice', api: '/system/notice/page',
    searchGate: 'noticeSearch', gates: ['noticeSearch', 'noticeAdvanced', 'noticeColumns', 'noticeCreate', 'noticeUpdate', 'noticeDelete', 'noticePush'],
    interact: { action: '点编辑开抽屉', clickSel: '[data-gate="noticeUpdate"]', assertSel: '.el-drawer:visible', shot: '04-通知公告-编辑抽屉.png' } },
  { key: '05-短信渠道', name: '短信渠道', route: '/system/messages/sms/sms-channel', api: '/system/sms-channel/page',
    searchGate: 'smsChSearch', gates: ['smsChSearch', 'smsChAdvanced', 'smsChColumns', 'smsChCreate', 'smsChUpdate', 'smsChDelete'] },
  { key: '06-短信模板', name: '短信模板', route: '/system/messages/sms/sms-template', api: '/system/sms-template/page',
    searchGate: 'smsTplSearch', gates: ['smsTplSearch', 'smsTplAdvanced', 'smsTplColumns', 'smsTplCreate', 'smsTplUpdate', 'smsTplDelete', 'smsTplSend'] },
  { key: '07-短信日志', name: '短信日志', route: '/system/messages/sms/sms-log', api: '/system/sms-log/page',
    searchGate: 'smsLogSearch', gates: ['smsLogSearch', 'smsLogAdvanced', 'smsLogColumns', 'smsLogDetail'] },
  { key: '08-邮箱账号', name: '邮箱账号', route: '/system/messages/mail/mail-account', api: '/system/mail-account/page',
    searchGate: 'mailAcSearch', gates: ['mailAcSearch', 'mailAcAdvanced', 'mailAcColumns', 'mailAcCreate', 'mailAcUpdate', 'mailAcDelete'] },
  { key: '09-邮件模版', name: '邮件模版', route: '/system/messages/mail/mail-template', api: '/system/mail-template/page',
    searchGate: 'mailTplSearch', gates: ['mailTplSearch', 'mailTplAdvanced', 'mailTplColumns', 'mailTplCreate', 'mailTplUpdate', 'mailTplDelete', 'mailTplSend'] },
  { key: '10-邮件记录', name: '邮件记录', route: '/system/messages/mail/mail-log', api: '/system/mail-log/page',
    searchGate: 'mailLogSearch', gates: ['mailLogSearch', 'mailLogAdvanced', 'mailLogColumns', 'mailLogDetail'] }
]

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

let pageErrors = []
let consoleErrors = []
let reqPaths = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)))
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)) })
page.on('request', (r) => { try { reqPaths.push(new URL(r.url()).pathname) } catch { reqPaths.push(r.url()) } })

// 页面存在多个隐藏 el-drawer / el-table 隐藏副本，一律 :visible 限定后取 first
const visible = async (sel) => page.locator(sel + ':visible').first().isVisible().catch(() => false)

// ---- 登录一次 ----
console.log('[login] 打开登录页…')
await page.goto(FRONT + '/login', { waitUntil: 'networkidle', timeout: 30000 })
await page.fill('input[placeholder="请输入分公司编码"]', 'JH-HEAD')
await page.fill('input[placeholder="请输入账号"]', 'admin')
await page.fill('input[placeholder="请输入密码"]', 'admin123')
await page.click('button.login-submit-btn')
await page.waitForTimeout(4000)
const loginOk = !page.url().includes('/login')
console.log('[login]', loginOk ? 'OK ' + page.url() : 'FAIL ' + page.url())
if (!loginOk) { await browser.close(); process.exit(1) }

const interactions = []

async function doInteract(p, spec) {
  const rows = await page.locator('tbody tr').count()
  if (!rows) {
    interactions.push({ page: p.name, action: spec.action, status: 'SKIP', detail: '列表 0 行，无行内入口可点' })
    return
  }
  const btn = page.locator(spec.clickSel + ':visible').first()
  if (!(await btn.isVisible().catch(() => false))) {
    interactions.push({ page: p.name, action: spec.action, status: 'SKIP', detail: '行内入口不可见（选择器 ' + spec.clickSel + '）' })
    return
  }
  await btn.click()
  await page.waitForSelector(spec.assertSel, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(1200)
  const drawerVisible = await visible(spec.assertSel)
  const drawerTitle = drawerVisible
    ? (await page.locator('.el-drawer__header:visible').first().textContent().catch(() => '') || '').trim()
    : ''
  await page.screenshot({ path: OUT + spec.shot, fullPage: false })
  // 关闭抽屉：Esc → 关闭按钮兜底
  await page.keyboard.press('Escape').catch(() => {})
  await page.waitForTimeout(800)
  if (await visible(spec.assertSel)) {
    await page.locator('.el-drawer__close-btn:visible').first().click({ timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(800)
  }
  interactions.push({
    page: p.name, action: spec.action, status: drawerVisible ? 'PASS' : 'FAIL',
    detail: (drawerVisible ? '抽屉打开，标题「' + drawerTitle + '」' : '抽屉未出现') + '，rows=' + rows,
    screenshot: '.workbuddy/pw/screenshot-S6/' + spec.shot
  })
}

const reports = []
for (const p of PAGES) {
  pageErrors = []; consoleErrors = []; reqPaths = []
  const rec = { key: p.key, name: p.name, route: p.route, checks: {}, pageerrors: [], consoleErrors: [] }
  try {
    await page.goto(FRONT + p.route, { waitUntil: 'networkidle', timeout: 30000 }).catch(async () => {
      await page.goto(FRONT + p.route, { waitUntil: 'domcontentloaded', timeout: 30000 })
    })
    await page.waitForSelector('.el-table', { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(2200)
    rec.url = page.url()
    rec.routeMatch = page.url().includes(p.route)
    rec.checks.search = await visible('[data-gate="' + p.searchGate + '"]')
    rec.checks.table = await visible('.el-table')
    rec.checks.pagination = await visible('.el-pagination')
    // gate 收集口径：data-gate 直挂 + data-covers 逗号分隔覆盖声明（columns 类 gate 挂在工具条 data-covers）
    const gatesFound = await page.$$eval('[data-gate], [data-covers]', (els) =>
      els.flatMap((e) => {
        const out = []
        const g = e.getAttribute('data-gate')
        if (g) out.push(g)
        const c = e.getAttribute('data-covers')
        if (c) out.push(...c.split(',').map((s) => s.trim()))
        return out
      })
    )
    rec.gatesFound = [...new Set(gatesFound)]
    rec.gatesMissing = p.gates.filter((g) => !rec.gatesFound.includes(g))
    rec.rows = await page.locator('tbody tr').count()
    rec.apiExpected = p.api
    rec.apiHit = reqPaths.some((u) => u.includes(p.api))
    rec.tnClassCount = await page.evaluate(() => document.querySelectorAll('[class*="tn-"]').length).catch(() => 0)
    await page.screenshot({ path: OUT + p.key + '.png', fullPage: false })
    rec.screenshot = '.workbuddy/pw/screenshot-S6/' + p.key + '.png'
    if (p.interact) await doInteract(p, p.interact)
  } catch (e) {
    rec.fatal = String(e).slice(0, 300)
  }
  rec.pageerrors = [...pageErrors]
  rec.consoleErrors = [...consoleErrors]
  rec.ok = !rec.fatal && rec.checks.search && rec.checks.table && rec.checks.pagination && rec.apiHit && rec.gatesMissing.length === 0 && rec.pageerrors.length === 0
  reports.push(rec)
  console.log(
    '[walk]', rec.ok ? 'PASS' : 'FAIL', p.name,
    '| search=' + rec.checks.search, 'table=' + rec.checks.table, 'pagination=' + rec.checks.pagination,
    'api=' + rec.apiHit, 'rows=' + rec.rows, 'gatesMissing=' + rec.gatesMissing.length,
    'pageerror=' + rec.pageerrors.length, rec.fatal ? '| FATAL ' + rec.fatal : ''
  )
}

await browser.close()

const totalPageerrors = reports.reduce((s, r) => s + r.pageerrors.length, 0)
const summary = {
  date: '2026-11-27',
  env: { front: FRONT, channel: 'msedge', headless: true, account: 'JH-HEAD/admin' },
  loginOk,
  pages: reports,
  interactions,
  totalPageerrors,
  allPass: reports.every((r) => r.ok)
}
fs.writeFileSync('C:/工作文件/15-天枢甲方TMS2026/.workbuddy/walk-s6-report.json', JSON.stringify(summary, null, 2))
console.log('[done] allPass=' + summary.allPass + ' totalPageerrors=' + totalPageerrors + ' → .workbuddy/walk-s6-report.json')
process.exit(summary.allPass && interactions.every((i) => i.status !== 'FAIL') ? 0 : 1)
