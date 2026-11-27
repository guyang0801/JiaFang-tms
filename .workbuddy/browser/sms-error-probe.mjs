// 探测 send-sms-code 在未配置短信渠道时的真实错误体，用于给出人话提示
const BASE = 'http://localhost:48080/admin-api'
const tenant = await (await fetch(`${BASE}/system/tenant/get-id-by-name?name=${encodeURIComponent('芋道源码')}`)).json()
const tenantId = tenant.data
const res = await fetch(`${BASE}/system/auth/send-sms-code`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'tenant-id': String(tenantId) },
  body: JSON.stringify({ mobile: '13800138000', scene: 23 })
})
console.log('tenant=' + tenantId, 'status=' + res.status)
console.log(await res.text())
