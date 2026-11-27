# -*- coding: utf-8 -*-
# 角色 S6 真实后端 E2E：create -> assign-users -> user-page -> 重复幂等 -> remove-users -> 删除 -> 内置保护
import json
import urllib.request

BASE = "http://127.0.0.1:48080/admin-api"


def call(method, path, token, body=None, params=None):
    url = BASE + path
    if params:
        from urllib.parse import urlencode
        url += "?" + urlencode(params)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + token)
    req.add_header("tenant-id", "1")
    if data:
        req.add_header("Content-Type", "application/json; charset=utf-8")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode("utf-8"))


def main():
    # 登录换新 token（避免会话过期）
    login = call("POST", "/system/auth/login", "", {"username": "admin", "password": "admin123"})
    assert login["code"] == 0, login
    token = login["data"]["accessToken"]
    results = []

    r = call("POST", "/system/role/create", token,
             {"name": "S6联调测试角色", "code": "csjh66", "sort": 99, "status": 0, "remark": "S6 E2E 临时角色"})
    results.append(("1.create", r))
    rid = r["data"]
    try:
        r = call("POST", "/system/role/assign-users", token, {"roleId": rid, "userIds": [1, 2]})
        results.append(("2.assign-users [1,2]", r))
        r = call("GET", "/system/role/user-page", token, params={"pageNo": 1, "pageSize": 10, "roleId": rid})
        results.append(("3.user-page total(期望2)", r.get("data", {}).get("total")))
        users = [(u["id"], u["username"], u["nickname"], u.get("deptName")) for u in r["data"]["list"]]
        results.append(("3a.成员明细", users))
        r = call("POST", "/system/role/assign-users", token, {"roleId": rid, "userIds": [1]})
        results.append(("4.重复添加(幂等期望成功)", r))
        r = call("GET", "/system/role/user-page", token, params={"pageNo": 1, "pageSize": 10, "roleId": rid})
        results.append(("4a.幂等后 total(期望2)", r.get("data", {}).get("total")))
        r = call("DELETE", "/system/role/remove-users", token, params={"roleId": rid, "userIds": "1"})
        results.append(("5.remove-users [1]", r))
        r = call("GET", "/system/role/user-page", token, params={"pageNo": 1, "pageSize": 10, "roleId": rid})
        results.append(("5a.移除后 total(期望1)", r.get("data", {}).get("total")))
        r = call("DELETE", "/system/role/remove-user", token, params={"roleId": rid, "userId": 2})
        results.append(("6.remove-user [2]", r))
        r = call("GET", "/system/role/user-page", token, params={"pageNo": 1, "pageSize": 10, "roleId": rid})
        results.append(("6a.移除后 total(期望0)", r.get("data", {}).get("total")))
        # 高级条件：用户昵称模糊（UserPageReqVO.conditions 链路，索引式参数绑定与前端 axios 序列化一致）
        r = call("GET", "/system/role/user-page", token, params={
            "pageNo": 1, "pageSize": 5, "roleId": rid,
            "conditions[0].field": "nickname", "conditions[0].op": "like", "conditions[0].value": "肖"})
        results.append(("7.user-page+conditions(nickname like 肖)", r.get("data", {}).get("total") if r.get("data") else r.get("msg")))
    finally:
        r = call("POST", "/system/role/assign-users", token, {"roleId": 1, "userIds": [2]})
        results.append(("8.内置角色保护 assign role1(期望1002002003)", r.get("code"), r.get("msg")))
        r = call("DELETE", "/system/role/remove-users", token, params={"roleId": 1, "userIds": "2"})
        results.append(("9.内置角色保护 remove role1(期望1002002003)", r.get("code"), r.get("msg")))
        r = call("DELETE", "/system/role/delete", token, params={"id": rid})
        results.append(("10.delete 测试角色", r))
    for row in results:
        print(row)


if __name__ == "__main__":
    main()
