-- Fund Insight Hub 数据库 schema
-- 字段尽量覆盖 yingmi-skill 能提供的所有信息

CREATE DATABASE IF NOT EXISTS fund_insight_hub
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE fund_insight_hub;

-- ───────── 基金主表（汇总信息：搜索+详情+业绩合并） ─────────
DROP TABLE IF EXISTS `fund`;
CREATE TABLE `fund` (
  `fund_code`        VARCHAR(16)  NOT NULL COMMENT '基金代码',
  `fund_name`        VARCHAR(128) NOT NULL COMMENT '基金名称',
  `fund_invest_type` VARCHAR(32)  DEFAULT NULL COMMENT '投资类型代码（01股票/02债券/03混合...）',
  `invest_type_name` VARCHAR(32)  DEFAULT NULL COMMENT '投资类型名（混合型/股票型...）',
  `invest_subtag`    VARCHAR(64)  DEFAULT NULL COMMENT '投资子标签（灵活配置/偏股...）',
  `industry_type`    VARCHAR(64)  DEFAULT NULL COMMENT '行业标签（半导体/医药...）',
  `risk5_level`      TINYINT      DEFAULT NULL COMMENT '风险等级 1-5',
  `status`           VARCHAR(8)   DEFAULT NULL COMMENT '基金状态（0正常）',
  `setup_date`       DATE         DEFAULT NULL COMMENT '成立日期',
  `nav`              DECIMAL(12,4) DEFAULT NULL COMMENT '最新单位净值',
  `nav_date`         VARCHAR(32)  DEFAULT NULL COMMENT '净值日期（原样中文）',
  `daily_return`     DECIMAL(10,4) DEFAULT NULL COMMENT '当日涨跌幅（小数，-0.0101=-1.01%）',
  `one_year_return`  DECIMAL(10,4) DEFAULT NULL COMMENT '近1年收益率（小数）',
  `setup_return`     DECIMAL(12,4) DEFAULT NULL COMMENT '成立以来收益（小数）',
  `net_asset`        VARCHAR(32)  DEFAULT NULL COMMENT '净资产规模（如 26.44亿）',
  `net_asset_update_date` VARCHAR(32) DEFAULT NULL COMMENT '规模更新日期',
  `sharpe`           DECIMAL(10,4) DEFAULT NULL COMMENT '夏普比率（近1年）',
  `volatility`       DECIMAL(10,4) DEFAULT NULL COMMENT '波动率（近1年，小数）',
  `max_drawdown`     DECIMAL(10,4) DEFAULT NULL COMMENT '最大回撤（近1年，小数，负值）',
  `return_quartile`  TINYINT      DEFAULT NULL COMMENT '收益能力分位（1-4）',
  `volatility_quartile` TINYINT   DEFAULT NULL COMMENT '抗波动分位',
  `drawdown_quartile` TINYINT     DEFAULT NULL COMMENT '抗回撤分位',
  `sharpe_quartile`  TINYINT      DEFAULT NULL COMMENT '夏普分位',
  `return_rank_pct`  DECIMAL(10,4) DEFAULT NULL COMMENT '收益同类百分位（如0.7213=优于72.13%）',
  `url`              VARCHAR(255) DEFAULT NULL COMMENT 'qieman 详情页',
  `keywords`         VARCHAR(255) DEFAULT NULL COMMENT '采集时命中的关键词（便于按主题筛选）',
  `updated_at`       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`fund_code`),
  KEY `idx_name` (`fund_name`),
  KEY `idx_type` (`fund_invest_type`),
  KEY `idx_risk` (`risk5_level`),
  KEY `idx_one_year` (`one_year_return`),
  KEY `idx_sharpe` (`sharpe`),
  KEY `idx_industry` (`industry_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='基金主表';

-- ───────── 资讯表 ─────────
DROP TABLE IF EXISTS `news`;
CREATE TABLE `news` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `title`        VARCHAR(512) NOT NULL COMMENT '标题',
  `summary`      TEXT         DEFAULT NULL COMMENT '摘要',
  `source`       VARCHAR(128) DEFAULT NULL COMMENT '来源',
  `url`          VARCHAR(512) DEFAULT NULL COMMENT '原文链接',
  `publish_time` VARCHAR(64)  DEFAULT NULL COMMENT '发布时间（原样字符串）',
  `category`     VARCHAR(64)  DEFAULT NULL COMMENT '分类（按关键词推断）',
  `keyword`      VARCHAR(64)  DEFAULT NULL COMMENT '采集关键词',
  `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_title` (`title`(80)),
  KEY `idx_category` (`category`),
  KEY `idx_publish` (`publish_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='财经资讯';

-- ───────── 市场行情指数（实时行情 + 估值温度） ─────────
DROP TABLE IF EXISTS `market_index`;
CREATE TABLE `market_index` (
  `id`           INT          NOT NULL AUTO_INCREMENT,
  `index_code`   VARCHAR(16)  NOT NULL COMMENT '指数代码（sh000001）',
  `name`         VARCHAR(64)  NOT NULL COMMENT '指数名称',
  `price`        DECIMAL(12,4) DEFAULT NULL COMMENT '最新点位',
  `open_price`   DECIMAL(12,4) DEFAULT NULL COMMENT '今日开盘',
  `pre_close`    DECIMAL(12,4) DEFAULT NULL COMMENT '昨日收盘',
  `high`         DECIMAL(12,4) DEFAULT NULL COMMENT '最高',
  `low`          DECIMAL(12,4) DEFAULT NULL COMMENT '最低',
  `change_pct`   DECIMAL(10,4) DEFAULT NULL COMMENT '涨跌幅（小数，0.0037=0.37%）',
  `volume`       DECIMAL(20,2) DEFAULT NULL COMMENT '成交量',
  `amount`       DECIMAL(20,2) DEFAULT NULL COMMENT '成交额',
  `trade_date`   VARCHAR(32)  DEFAULT NULL COMMENT '交易日期',
  `trade_time`   VARCHAR(32)  DEFAULT NULL COMMENT '交易时间',
  -- 估值温度（可选，来自 yingmi）
  `temperature`  DECIMAL(10,4) DEFAULT NULL COMMENT '估值温度',
  `rating`       VARCHAR(8)   DEFAULT NULL COMMENT '评级（L/M/H）',
  `rating_text`  VARCHAR(32)  DEFAULT NULL COMMENT '评级文案（低估/合理/高估）',
  `description`  VARCHAR(512) DEFAULT NULL COMMENT '说明',
  `updated_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_code` (`index_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='市场行情指数';
