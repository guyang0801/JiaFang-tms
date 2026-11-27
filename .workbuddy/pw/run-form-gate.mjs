// run-form-gate.mjs — form_validate_gate 的参数包装器（绕开 PowerShell 传 JSON 的转义坑）
// 用法：node run-form-gate.mjs <notice|smsCh|smsTpl|mailAc|mailTpl>
// 配置内置 5 个消息中心表单页：登录 → 打开对应抽屉 → 空提交必须被前端校验拦下
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const FRONT = 'http://localhost:80'
const LOGIN_STEPS = [
  { action: 'goto', path: FRONT + '/login' },
  { action: 'fill', selector: 'input[placeholder="请输入分公司编码"]', value: 'JH-HEAD' },
  { action: 'fill', selector: 'input[placeholder="请输入账号"]', value: 'admin' },
  { action: 'fill', selector: 'input[placeholder="请输入密码"]', value: 'admin123' },
  { action: 'click', selector: 'button.login-submit-btn' },
  { action: 'wait', ms: 4000 }
]

const PAGES = {
  notice: { route: '/system/messages/notice', createGate: '[data-gate="noticeCreate"]', report: 'form-validate-notice.json' },
  smsCh: { route: '/system/messages/sms/sms-channel', createGate: '[data-gate="smsChCreate"]', report: 'form-validate-sms-channel.json' },
  smsTpl: { route: '/system/messages/sms/sms-template', createGate: '[data-gate="smsTplCreate"]', report: 'form-validate-sms-template.json' },
  mailAc: { route: '/system/messages/mail/mail-account', createGate: '[data-gate="mailAcCreate"]', report: 'form-validate-mail-account.json' },
  mailTpl: { route: '/system/messages/mail/mail-template', createGate: '[data-gate="mailTplCreate"]', report: 'form-validate-mail-template.json' }
}

const key = process.argv[2]
const page = PAGES[key]
if (!page) {
  console.error('用法：node run-form-gate.mjs <' + Object.keys(PAGES).join('|') + '>')
  process.exit(2)
}

const opts = {
  url: FRONT + page.route,
  submit: '.el-drawer__footer button.el-button--primary:visible',
  forbid: ['/admin-api/'],
  error: '.el-form-item__error',
  minErrors: 1,
  wait: 2600,
  channel: 'msedge',
  report: 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/' + page.report,
  pwPath: 'C:/工作文件/15-天枢甲方TMS2026/.workbuddy/pw/node_modules',
  preSteps: [
    ...LOGIN_STEPS,
    { action: 'goto', path: FRONT + page.route },
    { action: 'wait', ms: 2500 },
    { action: 'click', selector: page.createGate + ' button.el-button--primary' },
    { action: 'wait', ms: 1200 }
  ]
}

const gatePath = 'C:/Users/guyan/.trae-cn/skills/e2e-dev-workflow/源码/scripts/ui/form_validate_gate.mjs'
const argv = ['node', 'form_validate_gate.mjs']
for (const [k, v] of Object.entries(opts)) {
  argv.push('--' + (k === 'preSteps' ? 'pre-steps' : k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())))
  argv.push(typeof v === 'string' ? v : JSON.stringify(v))
}
process.argv = argv
await import('file:///' + gatePath.replace(/\\/g, '/'))
