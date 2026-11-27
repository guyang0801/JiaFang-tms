-- 用户管理原型测试数据（tenant_id=1，deleted=0；幂等：已存在则跳过）
USE baoqi_tms_local;

-- 1) 组织树（禾丰口径，id 从 300 起，避开芋道演示数据 100~125）
INSERT INTO system_dept (id, name, parent_id, sort, status, creator, updater, tenant_id, deleted)
SELECT * FROM (
  SELECT 300 id, '集团总部' name, 0 parent_id, 1 sort, 0 status, 'admin' creator, 'admin' updater, 1 tenant_id, b'0' deleted UNION ALL
  SELECT 301, '物流部', 300, 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 302, '信息部', 300, 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 310, '天津分公司', 0, 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 311, '天津调度中心', 310, 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 320, '上海分公司', 0, 3, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 330, '广州分公司', 0, 4, 0, 'admin', 'admin', 1, b'0'
) t
WHERE NOT EXISTS (SELECT 1 FROM system_dept d WHERE d.id = t.id);

-- 2) 岗位（与前端 postOptions 对齐）
INSERT INTO system_post (id, name, code, sort, status, creator, updater, tenant_id, deleted)
SELECT * FROM (
  SELECT 300 id, '调度员' name, 'jh_dispatcher' code, 1 sort, 0 status, 'admin' creator, 'admin' updater, 1 tenant_id, b'0' deleted UNION ALL
  SELECT 301, '结算员', 'jh_settlement', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 302, '分公司管理员', 'jh_branch_admin', 3, 0, 'admin', 'admin', 1, b'0'
) t
WHERE NOT EXISTS (SELECT 1 FROM system_post p WHERE p.id = t.id);

-- 3) 角色（与前端 roleOptions 对齐；数据范围走角色管理；type=2 自定义角色）
INSERT INTO system_role (id, name, code, sort, data_scope, data_scope_dept_ids, status, type, remark, creator, updater, tenant_id, deleted)
SELECT * FROM (
  SELECT 300 id, '分公司管理员' name, 'jh_branch_admin' code, 1 sort, 2 data_scope, '' data_scope_dept_ids, 0 status, 2 type, '测试数据' remark, 'admin' creator, 'admin' updater, 1 tenant_id, b'0' deleted UNION ALL
  SELECT 301, '物流部管理员', 'jh_logistics_admin', 2, 2, '', 0, 2, '测试数据', 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 302, '调度员', 'jh_dispatcher', 3, 1, '', 0, 2, '测试数据', 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 303, '只读观察员', 'jh_viewer', 4, 1, '', 0, 2, '测试数据', 'admin', 'admin', 1, b'0'
) t
WHERE NOT EXISTS (SELECT 1 FROM system_role r WHERE r.id = t.id);

-- 4) 测试账号（密码哈希复用 admin 的 bcrypt，即 admin123 可登录）
INSERT INTO system_users (id, username, password, nickname, remark, dept_id, post_ids, email, mobile, sex, status, creator, updater, tenant_id, deleted)
SELECT * FROM (
  SELECT 300 id, 'jhwuli001' username, '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG' password, '王强' nickname, '测试数据' remark, 301 dept_id, '[300,301]' post_ids, 'wangqiang@hefeng.com' email, '13800000301' mobile, 1 sex, 0 status, 'admin' creator, 'admin' updater, 1 tenant_id, b'0' deleted UNION ALL
  SELECT 301, 'jhwuli002', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '李梅', '测试数据', 301, '[300]', 'limei@hefeng.com', '13800000302', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 302, 'jhxx001', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '赵磊', '测试数据', 302, '[302]', 'zhaolei@hefeng.com', '13800000303', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 303, 'jhxx002', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '陈静', '测试数据', 302, NULL, NULL, '13800000304', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 310, 'jhadmin_tj', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '刘建国', '测试数据：天津分公司管理员', 310, '[302]', 'liujianguo@hefeng.com', '13900000310', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 311, 'jhtj001', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '孙伟', '测试数据', 310, '[300]', 'sunwei@hefeng.com', '13900000311', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 312, 'jhtj002', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '周敏', '测试数据', 310, '[301]', 'zhoumin@hefeng.com', '13900000312', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 313, 'jhtj003', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '吴浩', '测试数据', 311, '[300]', 'wuhao@hefeng.com', '13900000313', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 314, 'jhtj004', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '郑丽', '测试数据', 311, '[301]', 'zhengli@hefeng.com', '13900000314', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 315, 'jhtj005', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '冯军', '测试数据：已停用', 311, '[300]', 'fengjun@hefeng.com', '13900000315', 1, 1, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 320, 'jhadmin_sh', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '沈国庆', '测试数据：上海分公司管理员', 320, '[302]', 'shenguoqing@hefeng.com', '13700000320', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 321, 'jhsh001', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '蒋芳', '测试数据', 320, '[301]', 'jiangfang@hefeng.com', '13700000321', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 322, 'jhsh002', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '韩磊', '测试数据', 320, '[300]', 'hanlei@hefeng.com', '13700000322', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 323, 'jhsh003', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '曹阳', '测试数据', 320, '[301]', 'caoyang@hefeng.com', '13700000323', 1, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 330, 'jhadmin_gz', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '高文静', '测试数据：广州分公司管理员', 330, '[302]', 'gaowenjing@hefeng.com', '13600000330', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 331, 'jhgz001', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '许婷', '测试数据', 330, '[300]', 'xuting@hefeng.com', '13600000331', 2, 0, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 332, 'jhgz002', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '邓超', '测试数据：已停用', 330, '[302]', 'dengchao@hefeng.com', '13600000332', 1, 1, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 333, 'jhgz003', '$2a$04$.vd8nPeLwxt6hnSzmAoAyul8BOLX7Cib6QhcxRe30rfvrIPQHH1OG', '肖雪', '测试数据', 330, '[301]', 'xiaoxue@hefeng.com', '13600000333', 2, 0, 'admin', 'admin', 1, b'0'
) t
WHERE NOT EXISTS (SELECT 1 FROM system_users u WHERE u.id = t.id);

-- 5) 用户-角色挂接（一人一主角色；分公司管理员 3 人）
INSERT INTO system_user_role (user_id, role_id, creator, updater, tenant_id, deleted)
SELECT * FROM (
  SELECT 300 user_id, 301 role_id, 'admin' creator, 'admin' updater, 1 tenant_id, b'0' deleted UNION ALL
  SELECT 301, 301, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 302, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 303, 303, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 310, 300, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 311, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 312, 301, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 313, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 314, 303, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 315, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 320, 300, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 321, 301, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 322, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 323, 301, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 330, 300, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 331, 302, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 332, 303, 'admin', 'admin', 1, b'0' UNION ALL
  SELECT 333, 301, 'admin', 'admin', 1, b'0'
) t
WHERE NOT EXISTS (SELECT 1 FROM system_user_role ur WHERE ur.user_id = t.user_id AND ur.role_id = t.role_id);
