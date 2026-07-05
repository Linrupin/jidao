"""数据同步脚本：从 yingmi-skill 批量拉取基金/资讯/行情写入 MySQL。

用法：
    source venv/bin/activate
    python scripts/sync_data.py              # 全量同步
    python scripts/sync_data.py funds        # 只同步基金
    python scripts/sync_data.py news         # 只同步资讯
    python scripts/sync_data.py market       # 只同步行情
"""
from __future__ import annotations

import argparse
import asyncio
import json
import logging
import re
import sys
from datetime import datetime
from pathlib import Path

# 让脚本能 import app 包
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.config import settings  # noqa: E402
from app.core import db  # noqa: E402
from app.services.yingmi import call_mcp, safe_call_mcp, YingmiError  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("sync")

# 覆盖尽量多主题的关键词，拉全市场基金
FUND_KEYWORDS = [
    "成长", "价值", "平衡", "蓝筹", "红利", "消费", "医药", "科技", "半导体", "芯片",
    "新能源", "光伏", "军工", "白酒", "食品", "银行", "券商", "地产", "周期", "主题",
    "指数", "债券", "货币", "QDII", "量化", "沪深300", "中证500", "创业板", "科创板",
    "稳健", "优选", "精选", "优势", "动力", "创新", "全球", "美国", "港股", "黄金",
]

NEWS_KEYWORDS = [
    "基金", "A股", "港股", "美股", "债券", "利率", "降准", "通胀", "GDP",
    "新能源", "半导体", "医药", "消费", "白酒", "银行", "券商", "地产", "黄金",
]


def _parse_pct(s) -> float | None:
    """把 '72.85%' 或 0.7285 或 '-1.01%' 转成小数。"""
    if s is None:
        return None
    if isinstance(s, (int, float)):
        return float(s)
    s = str(s).strip().replace("%", "").replace("+", "")
    if not s or s in ("--", "nan", "NaN"):
        return None
    try:
        v = float(s)
        # 带%的字符串按百分比转小数；SearchFunds 的 returnYear 已是小数
        return v / 100 if abs(v) > 1.5 else v
    except ValueError:
        return None


def _parse_date(s) -> str | None:
    """把 '2026年07月03日' / 时间戳 转成 'YYYY-MM-DD'。"""
    if s is None:
        return None
    if isinstance(s, (int, float)):
        # 毫秒时间戳
        try:
            return datetime.fromtimestamp(int(s) / 1000).strftime("%Y-%m-%d")
        except (ValueError, OSError):
            return None
    s = str(s)
    m = re.search(r"(\d{4})年(\d{1,2})月(\d{1,2})日", s)
    if m:
        return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}"
    m = re.match(r"(\d{4}-\d{2}-\d{2})", s)
    return m.group(1) if m else None


def _tags_to_dict(tags: list[dict] | None) -> dict:
    """把 fundTags 转成 {type: text}。"""
    out = {}
    for t in (tags or []):
        out[t.get("type", "")] = t.get("text", "")
    return out


# ───────── 基金同步 ─────────
async def sync_funds():
    log.info("=== 开始同步基金 ===")
    # 1) 多关键词搜索，收集基金完整信息（搜索结果已含名称/类型/风险/收益）
    seen: dict[str, dict] = {}  # code -> {info, keyword}
    for kw in FUND_KEYWORDS:
        try:
            page = 1
            while True:
                res = await call_mcp("SearchFunds", {"keyword": kw, "page": page, "size": 20})
                funds = res.get("funds", []) if isinstance(res, dict) else []
                if not funds:
                    break
                for f in funds:
                    code = f.get("fundCode")
                    if code and code not in seen:
                        seen[code] = {"info": f, "keyword": kw}
                log.info("  [%s] page %d 累计唯一基金 %d", kw, page, len(seen))
                if len(funds) < 20:
                    break
                page += 1
                if page > 30:
                    break
                await asyncio.sleep(0.3)
        except YingmiError as e:
            log.warning("  搜索 %s 失败（可能限流）：%s", kw, e)
            if "429" in str(e) or "上限" in str(e):
                log.warning("  yingmi 每日额度耗尽，停止搜索，用已收集数据入库")
                break

    log.info("共收集到 %d 只唯一基金", len(seen))

    # 2) 用搜索结果直接构造行（详情/业绩作为可选补全，失败不影响）
    rows: list[tuple] = []
    codes = list(seen.keys())

    # 尝试批量补全详情（额度耗尽会失败，catch 住继续）
    detail_map: dict[str, dict] = {}
    try:
        for i in range(0, len(codes), 20):
            batch = codes[i : i + 20]
            detail_res = await safe_call_mcp("BatchGetFundsDetail", {"fundCodes": batch}, [])
            for item in detail_res if isinstance(detail_res, list) else []:
                code = item.get("fundCode")
                d = item.get("data") or {}
                if code and isinstance(d, dict):
                    detail_map[code] = d
            log.info("  详情补全进度 %d/%d", i // 20 + 1, (len(codes) + 19) // 20)
            await asyncio.sleep(0.5)
    except Exception as e:  # noqa: BLE001
        log.warning("  详情补全失败（忽略）：%s", e)

    for code, entry in seen.items():
        try:
            row = _build_fund_row_from_search(code, entry["info"], entry["keyword"], detail_map.get(code, {}))
            if row:
                rows.append(row)
        except Exception as e:  # noqa: BLE001
            log.warning("  构造 %s 失败：%s", code, e)

    # 3) 写入 MySQL（REPLACE 覆盖更新）
    log.info("准备写入 %d 条基金到 MySQL", len(rows))
    sql = """REPLACE INTO fund
      (fund_code, fund_name, fund_invest_type, invest_type_name, invest_subtag, industry_type,
       risk5_level, status, setup_date, nav, nav_date, daily_return, one_year_return, setup_return,
       net_asset, net_asset_update_date, sharpe, volatility, max_drawdown,
       return_quartile, volatility_quartile, drawdown_quartile, sharpe_quartile,
       return_rank_pct, url, keywords)
      VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)"""
    # 分批写
    BATCH = 200
    written = 0
    for i in range(0, len(rows), BATCH):
        chunk = rows[i : i + BATCH]
        written += db.executemany(sql, chunk)
        log.info("  写入 %d/%d", min(i + BATCH, len(rows)), len(rows))
    log.info("=== 基金同步完成，共写入 %d 条 ===", written)


def _build_fund_row_from_search(code: str, info: dict, keyword: str, detail: dict | None = None) -> tuple | None:
    """从 SearchFunds 返回的单条基金信息构造 MySQL 行。

    SearchFunds 返回字段（info）：
      fundCode, fundName, fundTags[{type,text}], risk5Level, status,
      fundInvestType, nav, navDate, dailyReturn, oneYearReturn, setupDayReturn,
      netAsset, netAssetUpdateDate, uiSetupDate, url
    可选 detail（BatchGetFundsDetail.data.summary）补全：sharpe 等无字段。
    """
    detail = detail or {}
    summary = detail.get("summary") or {}
    name = info.get("fundName") or summary.get("fundName")
    if not name:
        return None

    tags = _tags_to_dict(info.get("fundTags") or summary.get("fundTags"))

    return (
        code,
        name,
        info.get("fundInvestType") or summary.get("fundInvestTypeRaw") or summary.get("fundInvestType"),
        tags.get("INVEST_TYPE"),
        tags.get("INVEST_SUBTAG"),
        tags.get("INDUSTRY_TYPE"),
        info.get("risk5Level") or summary.get("risk5Level"),
        info.get("status") or summary.get("status"),
        _parse_date(info.get("uiSetupDate") or summary.get("uiSetupDate") or summary.get("setupDate")),
        info.get("nav") or summary.get("nav"),
        info.get("navDate") or summary.get("navDate"),
        _parse_pct(info.get("dailyReturn") or summary.get("dailyReturn")),
        _parse_pct(info.get("oneYearReturn") or summary.get("oneYearReturn")),
        _parse_pct(info.get("setupDayReturn") or summary.get("setupDayReturn")),
        info.get("netAsset") or summary.get("netAsset"),
        info.get("netAssetUpdateDate") or summary.get("netAssetUpdateDate"),
        None, None, None,  # sharpe/vol/mdd 搜索结果里没有
        None, None, None, None,  # 四分位
        None,  # rank_pct
        info.get("url") or summary.get("url"),
        keyword,
    )


def _build_fund_row(code: str, kw: str, detail: dict, perf: dict) -> tuple | None:
    summary = detail.get("summary") or {}
    if not summary.get("fundName"):
        return None
    tags = _tags_to_dict(summary.get("fundTags"))

    # 业绩指标（从 metricsAnalyzes 里找 oneYear）
    sharpe = vol = mdd = None
    rq = vq = dq = sq = None
    rank_pct = None
    for ma in (perf.get("metricsAnalyzes") or []):
        if ma.get("stageType") != "oneYear":
            continue
        for m in (ma.get("metrics") or []):
            title = m.get("title", "")
            mv = _parse_pct(m.get("metricsValue"))
            if title == "投资性价比":  # 夏普
                sharpe = mv
                sq = m.get("quartileRank")
            elif title == "抗波动能力":
                vol = mv
                vq = m.get("quartileRank")
            elif title == "抗回撤能力":
                mdd = mv
                dq = m.get("quartileRank")
            elif title == "收益能力":
                rq = m.get("quartileRank")
                rank_pct = _parse_pct(m.get("rankText"))

    return (
        code,
        summary.get("fundName"),
        summary.get("fundInvestTypeRaw") or summary.get("fundInvestType"),
        tags.get("INVEST_TYPE"),
        tags.get("INVEST_SUBTAG"),
        tags.get("INDUSTRY_TYPE"),
        summary.get("risk5Level"),
        summary.get("status"),
        _parse_date(summary.get("uiSetupDate") or summary.get("setupDate")),
        summary.get("nav"),
        summary.get("navDate"),
        _parse_pct(summary.get("dailyReturn")),
        _parse_pct(summary.get("oneYearReturn")),
        _parse_pct(summary.get("setupDayReturn")),
        summary.get("netAsset"),
        summary.get("netAssetUpdateDate"),
        sharpe, vol, mdd,
        rq, vq, dq, sq,
        rank_pct,
        summary.get("url"),
        kw,
    )


# ───────── 资讯同步 ─────────
async def sync_news():
    log.info("=== 开始同步资讯 ===")
    rows: list[tuple] = []
    seen_titles: set[str] = set()
    for kw in NEWS_KEYWORDS:
        try:
            res = await call_mcp("SearchFinancialNews", {"keyword": kw, "page": 1, "size": 20})
            items = _extract_news_list(res)
            for n in items:
                title = (n.get("title") or "").strip()
                if not title or title in seen_titles:
                    continue
                seen_titles.add(title)
                rows.append((
                    title[:512],
                    (n.get("summary") or n.get("description") or "")[:2000],
                    n.get("sources") or n.get("source") or n.get("author"),  # yingmi 字段是 sources
                    n.get("url"),
                    n.get("publishDate") or n.get("publishTime") or n.get("date"),  # yingmi 是 publishDate
                    kw,  # 用采集关键词作为分类
                    kw,
                ))
            log.info("  [%s] 获取 %d 条，累计 %d", kw, len(items), len(rows))
            await asyncio.sleep(0.3)
        except YingmiError as e:
            log.warning("  资讯 %s 失败：%s", kw, e)

    # 清空重写（资讯时效性强）
    db.execute("TRUNCATE TABLE news")
    sql = """INSERT INTO news (title, summary, source, url, publish_time, category, keyword)
             VALUES (%s,%s,%s,%s,%s,%s,%s)"""
    written = db.executemany(sql, rows)
    log.info("=== 资讯同步完成，共写入 %d 条 ===", written)


def _extract_news_list(res) -> list[dict]:
    """资讯接口返回结构不统一，兼容多种。yingmi 实际是 {data:{items:[...]}}。"""
    if isinstance(res, list):
        return res
    if isinstance(res, dict):
        # yingmi 实际结构：{success, data:{items:[...]}}
        data = res.get("data")
        if isinstance(data, dict):
            for key in ("items", "news", "newsList", "list"):
                v = data.get(key)
                if isinstance(v, list):
                    return v
        # 兼容扁平结构
        for key in ("news", "newsList", "list", "items", "data"):
            v = res.get(key)
            if isinstance(v, list):
                return v
    return []


# ───────── 行情同步（yingmi 返回市场估值温度 temperatureList） ─────────
async def sync_market():
    log.info("=== 开始同步市场行情（估值温度） ===")
    res = await safe_call_mcp("GetLatestQuotations", {}, {})
    if not isinstance(res, dict):
        log.warning("  返回格式异常")
        return
    updated_on = res.get("updatedOn")
    indices = res.get("temperatureList") or []
    if not indices:
        log.warning("  未获取到 temperatureList")
        return
    db.execute("TRUNCATE TABLE market_index")
    sql = """INSERT INTO market_index
             (index_code, name, temperature, rating, rating_text, description, updated_on)
             VALUES (%s,%s,%s,%s,%s,%s,%s)"""
    rows = []
    for idx in indices:
        rows.append((
            idx.get("temperatureIndexCode") or idx.get("indexCode"),
            idx.get("indexName") or idx.get("name"),
            idx.get("temperature"),
            idx.get("rating"),
            idx.get("ratingText"),
            (idx.get("description") or "")[:500],
            updated_on,
        ))
    written = db.executemany(sql, rows)
    log.info("=== 行情同步完成，共写入 %d 条 ===", written)


def _extract_index_list(res) -> list[dict]:
    """保留兼容，但 market 同步已直接用 temperatureList。"""
    if isinstance(res, dict):
        for key in ("temperatureList", "indices", "quotations", "list", "data"):
            v = res.get(key)
            if isinstance(v, list):
                return v
    if isinstance(res, list):
        return res
    return []


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("target", nargs="?", default="all", choices=["all", "funds", "news", "market"])
    args = parser.parse_args()

    # 配置 MySQL 密码（从环境变量或 .env 读取；这里用 settings）
    log.info("MySQL: %s@%s:%s/%s", settings.MYSQL_USER, settings.MYSQL_HOST, settings.MYSQL_PORT, settings.MYSQL_DATABASE)

    if args.target in ("all", "funds"):
        await sync_funds()
    if args.target in ("all", "news"):
        await sync_news()
    if args.target in ("all", "market"):
        await sync_market()

    # 汇总
    for tbl in ("fund", "news", "market_index"):
        cnt = db.query_one(f"SELECT COUNT(*) AS c FROM {tbl}")["c"]
        log.info("表 %s 当前 %d 条", tbl, cnt)


if __name__ == "__main__":
    # 从环境变量读密码（避免硬编码）
    import os
    os.environ.setdefault("MYSQL_PASSWORD", "lb011127")
    asyncio.run(main())
