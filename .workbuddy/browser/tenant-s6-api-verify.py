# S6 服务端用例实测：D-T-07 额度拦截 / TC-018 套餐切换 / TC-019 非法状态 / D-T-03 失败明细下载
# 依据：MD文档/01-系统管理/01-租户管理/测试/测试用例-租户管理.md
import json, urllib.request

st = json.load(open('.workbuddy/pw/tenant-s6-storage-state.json', encoding='utf-8'))
token = None
for o in st.get('origins', []):
    for kv in o.get('localStorage', []):
        if kv['name'] == 'ACCESS_TOKEN':
            token = json.loads(kv['value'])['v'].strip('"')
BASE = 'http://127.0.0.1:48080/admin-api'
HDR = {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'tenant-id': '1'}

def call(method, path, body=None, raw=False):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body else None,
                                 headers=HDR, method=method)
    try:
        with urllib.request.urlopen(req) as r:
            data = r.read()
            if raw:
                return r.status, r.headers.get('Content-Type', ''), len(data)
            return r.status, json.loads(data.decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, body[:200]

results = {}

# 0) 取冒烟租户当前数据（get）
st_, get_r = call('GET', '/system/tenant/get?id=301')
tenant = get_r['data']
print('GET tenant:', st_, get_r['code'], tenant['code'], tenant['accountCount'])

# 1) TC-017 / D-T-07：额度下调至已有账号数以下（当前 1 个管理员账号，改额度 0）
body = {k: tenant[k] for k in ('id', 'code', 'name', 'contactName', 'contactMobile', 'status', 'packageId', 'expireTime')}
body['accountCount'] = 0
st_, r = call('PUT', '/system/tenant/update', body)
results['TC017_quota_lower'] = {'http': st_, 'biz_code': r.get('code'), 'msg': r.get('msg')}
print('TC-017:', st_, r.get('code'), r.get('msg'))

# 2) TC-018：套餐切换（1 -> 2）应放行
body2 = dict(body); body2['accountCount'] = 500; body2['packageId'] = 2
st_, r = call('PUT', '/system/tenant/update', body2)
results['TC018_package_change'] = {'http': st_, 'biz_code': r.get('code'), 'msg': r.get('msg')}
print('TC-018:', st_, r.get('code'), r.get('msg'))

# 3) TC-019：非法状态值 9
st_, r = call('PUT', '/system/tenant/update-status?id=301&status=9')
results['TC019_invalid_status'] = {'http': st_, 'biz_code': r.get('code'), 'msg': r.get('msg')}
print('TC-019:', st_, r.get('code'), r.get('msg'))

# 4) TC-007：合法启停 update-status（停用 2，再恢复待启用 0 不必要——留停用态）
st_, r = call('PUT', '/system/tenant/update-status?id=301&status=2')
results['TC007_toggle'] = {'http': st_, 'biz_code': r.get('code'), 'msg': r.get('msg')}
print('TC-007:', st_, r.get('code'), r.get('msg'))

# 5) D-T-03：失败明细下载（带两行失败数据）
st_, ctype, size = call('POST', '/system/tenant/import-failure-export',
                        [{'rowNo': 1, 'reason': '租户编码重复'}, {'rowNo': 2, 'reason': '联系手机须为 11 位数字'}],
                        raw=True)
results['DT03_failure_excel'] = {'http': st_, 'content_type': ctype, 'bytes': size}
print('D-T-03:', st_, ctype, size, 'bytes')

json.dump(results, open('.workbuddy/s6-api-verify.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('saved .workbuddy/s6-api-verify.json')
