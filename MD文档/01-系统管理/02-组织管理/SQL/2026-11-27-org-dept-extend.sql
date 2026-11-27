-- =====================================================================
-- 2026-11-27 · 组织管理 S5 扩列（开发设计-组织管理 V1.1 §5.0 / 缺口 D-ORG-03）
-- 目的：system_dept（复用芋道部门表）增加 code（组织编码）、leader（文本负责人）、
--       remark（备注）三列 + 租户内编码唯一索引；并为存量租户补建 0 级根组织（D-ORG-04）。
-- 适用：MySQL 8
-- 执行前请备份 system_dept。
-- 说明：芋道原生 leader_user_id/phone/email 保留不动，不由组织管理维护。
-- =====================================================================

ALTER TABLE `system_dept`
    ADD COLUMN `code` varchar(32) NULL COMMENT '组织编码（租户内唯一，软删后不回收）' AFTER `status`,
    ADD COLUMN `leader` varchar(20) NULL COMMENT '负责人（文本）' AFTER `code`,
    ADD COLUMN `remark` varchar(200) NULL COMMENT '备注' AFTER `leader`;

-- 编码租户内唯一：软删数据参与唯一性（deleted 入索引），NULL 编码不参与（MySQL 唯一索引多 NULL 放行）
ALTER TABLE `system_dept`
    ADD UNIQUE INDEX `uk_org_code` (`tenant_id`, `code`, `deleted`);

-- 存量租户补建 0 级根组织（D-ORG-04）：每租户一条 parentId=0 的根部门，名称=租户名，code=ORG-000
-- （新开租户由 OrganizationService.ensureRootOrg 懒补建，此脚本兜底存量租户）
INSERT INTO `system_dept` (`name`, `parent_id`, `sort`, `status`, `code`, `remark`, `tenant_id`, `creator`, `updater`)
SELECT t.`name`, 0, 0, 0, 'ORG-000', '系统预置 0 级根组织，不可删除/停用/移动', t.`id`, '1', '1'
FROM `system_tenant` t
WHERE NOT EXISTS (
    SELECT 1 FROM `system_dept` d
    WHERE d.`parent_id` = 0 AND d.`tenant_id` = t.`id` AND d.`deleted` = 0
);
