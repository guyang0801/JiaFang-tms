// 用真实账号手机号验证「发送验证码」链路：预期走到短信渠道配置缺失
const BASE = 'http://localhost:48080/admin-api'
const H = (t) => ({ 'Content-Type': 'application/json', 'tenant-id': '1', Authorization: 'Bearer ' + t })

const login = await (await fetch(`${BASE}/system/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'tenant-id': '1' },
  body: JSON.stringify({ username: 'admin', password: 'admin123' })
})).json()
if (!login.data?.accessToken) { console.log('LOGIN_FAIL ' + JSON.stringify(login)); process.exit(0) }
const token = login.data.accessToken

const users = await (await fetch(`${BASE}/system/user/page?pageNo=1&pageSize=20`, { headers: H(token) })).json()
const withMobile = (users.data?.list || []).filter((u) => u.mobile)
console.log('users_with_mobile=' + withMobile.length)
if (!withMobile.length) { console.log('NO_MOBILE'); process.exit(0) }
const u = withMobile[0]
console.log('pick=' + u.username + ' mobile=' + u.mobile + ' tenant=' + u.tenantId)

const r = await fetch(`${BASE}/system/auth/send-sms-code`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'tenant-id': String(u.tenantId ?? 1) },
  body: JSON.stringify({ mobile: u.mobile, scene: 23 })
})
console.log('send_sms_code -> ' + (await r.text()))
