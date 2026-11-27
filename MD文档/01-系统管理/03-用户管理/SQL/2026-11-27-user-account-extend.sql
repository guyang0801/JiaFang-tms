-- =====================================================================
-- 2026-11-27 · 用户管理 S5 扩列（开发设计-用户管理 V1.1 §4 缺口 G-U01/G-U02）
-- 目的：system_users 增加 expire_time（到期时间）、account_type（账号类型）、
--       lock_status（锁定状态）三列；并注册到期回收定时任务（G-U01）。
-- 适用：MySQL 8
-- 执行前请备份 system_users。
-- =====================================================================

ALTER TABLE `system_users`
    ADD COLUMN `expire_time` datetime NULL COMMENT '账号到期时间（G-U01），NULL 表示不限期；启用时校验必须晚于当前时间' AFTER `status`,
    ADD COLUMN `account_type` tinyint NULL DEFAULT 1 COMMENT '账号类型（G-U02）：1=内部账号 2=承运商账号' AFTER `expire_time`,
    ADD COLUMN `lock_status` tinyint NOT NULL DEFAULT 0 COMMENT '锁定状态（G-U02）：0=正常 1=已锁定（登录连续失败，REQ-100）' AFTER `account_type`;

-- 存量账号默认不限期 + 内部账号 + 未锁定（列默认值已覆盖，此句为显式兜底）
UPDATE `system_users` SET `account_type` = 1 WHERE `account_type` IS NULL;

-- 到期回收 Job（G-U01）：每小时扫描 expire_time < now 且启用中的账号，置为停用
-- handler_name 对应 cn.iocoder.yudao.module.system.job.user.UserExpireRecycleJob
-- 状态 2 = NORMAL（JobStatusEnum）；服务重启后由 Quartz 自动调度，也可在「定时任务」管理页手动启动
INSERT INTO `infra_job` (`name`, `status`, `handler_name`, `handler_param`, `cron_expression`, `retry_count`, `retry_interval`, `monitor_timeout`, `creator`, `updater`)
VALUES ('用户到期回收', 2, 'UserExpireRecycleJob', '', '0 0 * * * ?', 0, 0, 0, '1', '1');
