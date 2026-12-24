-- ============================================================================
-- 拾光校园 · 校园活动服务平台 —— MySQL 8 生产库 DDL（核心 5 表）
-- 字符集 utf8mb4 / 排序规则 utf8mb4_0900_ai_ci / InnoDB / 外键与索引
-- 注意：
--   1. 本文件是生产迁移蓝图，面向 MySQL 8.0.16+（CHECK 约束生效）；本地实际运行的是
--      Node 内置 node:sqlite 的 SQLite 文件库（server/data/campus.sqlite），业务 SQL 为
--      SQLite 方言，切换 MySQL 需要把 src/db.js 的数据访问层改写为异步 mysql2 驱动
--      （当前仓库未包含 MySQL 驱动，也未在本机 MySQL 实例上执行验证）。
--   2. SQLite 以 TEXT(+08:00 ISO 字符串) 存时间；MySQL 版用 DATETIME(3)，
--      迁移时需要把 ISO 字符串转换为 DATETIME（建议统一 UTC 存储、展示层转 +08:00）。
--   3. cover / description / highlights / notices / detail 在 SQLite 为 JSON 文本，
--      MySQL 使用原生 JSON 类型。
--   4. 种子辅助账号（stu_p000..stu_p084、org_002..org_006）与正式环境无关，
--      生产迁移只需导入真实用户、活动与报名。
-- 执行：mysql -u root -p --default-character-set=utf8mb4 < server/sql/schema.mysql.sql
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------- 用户
CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(64)  NOT NULL COMMENT '用户业务 ID：stu_001 / org_001 / admin_001 等',
  name          VARCHAR(64)  NOT NULL COMMENT '姓名 / 显示名称',
  role          ENUM('student','organizer','admin') NOT NULL COMMENT '角色：学生 / 组织者 / 管理员',
  account       VARCHAR(64)  NOT NULL COMMENT '登录账号（唯一）：演示学生为学号 2026010218，组织者 guyan，管理员 zhoulaoshi',
  password_hash VARCHAR(100) NOT NULL COMMENT 'bcryptjs 散列（cost=10），禁止存明文',
  student_id    VARCHAR(32)  NULL COMMENT '学号（学生）',
  college       VARCHAR(128) NOT NULL DEFAULT '' COMMENT '学院 / 所属单位',
  major_class   VARCHAR(128) NULL COMMENT '专业班级（学生）',
  phone         VARCHAR(32)  NOT NULL DEFAULT '' COMMENT '手机号',
  organizer_name VARCHAR(128) NULL COMMENT '组织者展示名 / 组织名称',
  avatar_text   VARCHAR(16)  NOT NULL DEFAULT '' COMMENT '头像文字（单字）',
  major         VARCHAR(64)  NULL COMMENT '专业（学生）',
  subtitle      VARCHAR(255) NOT NULL DEFAULT '' COMMENT '个人副标题（与前端 DEMO_USERS.subtitle 对应）',
  organization  VARCHAR(128) NULL COMMENT '组织者组织全称（与前端 organization 对应）',
  title         VARCHAR(64)  NULL COMMENT '头衔（组织者 / 管理员）',
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_account (account),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户（学生 / 组织者 / 管理员）';

-- ---------------------------------------------------------------------------- 活动
CREATE TABLE IF NOT EXISTS activities (
  id                    VARCHAR(64)  NOT NULL COMMENT '活动 ID：act_时间戳_随机串 或种子 act_xxx',
  title                 VARCHAR(128) NOT NULL DEFAULT '' COMMENT '活动标题',
  subtitle              VARCHAR(255) NOT NULL DEFAULT '' COMMENT '副标题',
  category              VARCHAR(32)  NOT NULL DEFAULT '' COMMENT '分类：讲座 / 文艺 / 体育 / 志愿 / 科技 / 赛事 / 社团',
  tag                   VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '短标签',
  cover                 JSON         NOT NULL COMMENT '封面对象 {gradient,accent,emoji,kicker,pattern}',
  start_time            DATETIME(3)  NULL COMMENT '活动开始时间（草稿可为空）',
  end_time              DATETIME(3)  NULL COMMENT '活动结束时间',
  registration_deadline DATETIME(3)  NULL COMMENT '报名截止时间（需早于开始时间）',
  location              VARCHAR(255) NOT NULL DEFAULT '' COMMENT '活动地点',
  organizer             VARCHAR(128) NOT NULL DEFAULT '' COMMENT '组织者显示名',
  organizer_id          VARCHAR(64)  NOT NULL COMMENT '归属组织者用户 ID',
  capacity              INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '容量（正整数；草稿可为 0）',
  audit_required        TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '报名是否需要组织者审核：0 否 1 是',
  status                ENUM('draft','pending_review','approved','rejected','published','offline') NOT NULL DEFAULT 'draft' COMMENT '活动流转状态',
  description           JSON         NOT NULL COMMENT '活动介绍段落数组',
  highlights            JSON         NOT NULL COMMENT '活动亮点数组',
  notices               JSON         NOT NULL COMMENT '报名须知数组',
  contact               VARCHAR(255) NOT NULL DEFAULT '' COMMENT '联系方式',
  target_audience       VARCHAR(255) NOT NULL DEFAULT '' COMMENT '面向人群',
  reject_reason         VARCHAR(500) NULL COMMENT '管理员驳回原因（仅 rejected）',
  created_at            DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  updated_at            DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  views                 INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '公开详情浏览量',
  PRIMARY KEY (id),
  KEY idx_activities_status (status),
  KEY idx_activities_organizer (organizer_id),
  KEY idx_activities_category (category),
  KEY idx_activities_status_created (status, created_at),
  CONSTRAINT fk_activities_organizer FOREIGN KEY (organizer_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_activities_capacity CHECK (capacity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='校园活动（草稿→待审核→通过/驳回→发布→下线）';

-- ---------------------------------------------------------------------------- 报名
CREATE TABLE IF NOT EXISTS registrations (
  id             VARCHAR(64)  NOT NULL COMMENT '报名 ID：reg_时间戳_随机串 或种子 reg_seed_XXXX',
  activity_id    VARCHAR(64)  NOT NULL COMMENT '所属活动 ID',
  user_id        VARCHAR(64)  NOT NULL COMMENT '报名学生用户 ID',
  name           VARCHAR(64)  NOT NULL COMMENT '报名姓名（取自账号资料）',
  student_id     VARCHAR(32)  NOT NULL COMMENT '学号',
  college        VARCHAR(128) NOT NULL COMMENT '学院',
  major_class    VARCHAR(128) NOT NULL COMMENT '专业班级',
  phone          VARCHAR(32)  NOT NULL COMMENT '联系手机号',
  remark         VARCHAR(255) NOT NULL DEFAULT '' COMMENT '备注（服务端截断 200 字）',
  status         ENUM('pending','approved','rejected','cancelled','checked_in') NOT NULL DEFAULT 'pending' COMMENT '报名状态：pending/approved/checked_in 占名额；rejected/cancelled 释放名额',
  checked_in     TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '是否已签到：0/1（冗余布尔，仅 checked_in 为 1）',
  created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '报名时间',
  reviewed_by    VARCHAR(64)  NULL COMMENT '审核人用户 ID',
  reviewed_at    DATETIME(3)  NULL COMMENT '审核时间（免审核直接通过的记录等于 createdAt）',
  review_reason  VARCHAR(500) NULL COMMENT '驳回报名原因（仅 rejected）',
  checked_in_at  DATETIME(3)  NULL COMMENT '签到时间',
  checked_in_by  VARCHAR(64)  NULL COMMENT '签到操作人用户 ID',
  cancelled_at   DATETIME(3)  NULL COMMENT '学生取消时间',
  checkin_code   CHAR(6)      NOT NULL COMMENT '6 位数字签到码（全局唯一）',
  PRIMARY KEY (id),
  UNIQUE KEY uk_registrations_checkin_code (checkin_code),
  KEY idx_reg_activity (activity_id),
  KEY idx_reg_user (user_id),
  KEY idx_reg_activity_status (activity_id, status),
  KEY idx_reg_user_activity (user_id, activity_id),
  KEY idx_reg_created (created_at),
  CONSTRAINT fk_registrations_activity FOREIGN KEY (activity_id) REFERENCES activities (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_registrations_user FOREIGN KEY (user_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_registrations_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_registrations_checkin_by FOREIGN KEY (checked_in_by) REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_registrations_checked_in CHECK (checked_in IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='活动报名记录（占位口径 pending/approved/checked_in）';

-- ---------------------------------------------------------------------------- 收藏
CREATE TABLE IF NOT EXISTS favorites (
  user_id     VARCHAR(64) NOT NULL COMMENT '收藏学生用户 ID',
  activity_id VARCHAR(64) NOT NULL COMMENT '被收藏活动 ID',
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '收藏时间',
  PRIMARY KEY (user_id, activity_id),
  KEY idx_favorites_activity (activity_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_favorites_activity FOREIGN KEY (activity_id) REFERENCES activities (id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生收藏（仅 published 可收藏；删除活动级联清理）';

-- ---------------------------------------------------------------------------- 审计日志
CREATE TABLE IF NOT EXISTS audit_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '自增日志 ID',
  actor_id    VARCHAR(64)  NULL COMMENT '操作者用户 ID（保留业务 ID，不设外键以保留历史日志）',
  action      VARCHAR(64)  NOT NULL COMMENT '动作：activity.create/update/submit/review.approve/review.reject/publish/offline/delete/favorite/unfavorite；registration.create/cancel/review.approve/review.reject/checkin/cancel_checkin',
  entity_type VARCHAR(32)  NOT NULL COMMENT '实体类型：activity / registration',
  entity_id   VARCHAR(64)  NULL COMMENT '实体 ID（活动 ID 或报名 ID）',
  detail      JSON         NULL COMMENT '动作详情（如驳回原因、validCount 等）',
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '操作时间',
  PRIMARY KEY (id),
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_actor (actor_id),
  KEY idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='关键业务操作审计日志';
