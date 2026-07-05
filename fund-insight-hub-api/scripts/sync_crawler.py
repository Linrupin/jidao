"""统一的网页爬虫数据同步脚本。

全部走公开网页接口，不依赖 yingmi MCP（避免限流）：
  1. 基金数据 ← 天天基金网排行接口（rankhandler.aspx，约2万只）
  2. 财经资讯 ← 东方财富搜索接口（search-api-web，多关键词）
  3. 市场行情 ← 新浪财经实时指数（hq.sinajs.cn，主要股指）

用法：
    source venv/bin/activate
    python scripts/sync_crawler.py              # 全量同步
    python scripts/sync_crawler.py funds        # 只同步基金
    python scripts/sync_crawler.py news         # 只同步资讯
    python scripts/sync_crawler.py market       # 只同步行情
"""
from __future__ import annotations

import json
import logging
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core import db  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("crawler")

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"


def _fetch(url: str, referer: str = "", encoding: str = "utf-8", timeout: int = 15) -> str:
    """通用 HTTP 请求。"""
    headers = {"User-Agent": UA}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode(encoding, errors="replace")


# ═══════════════════════════════════════════
#  1. 基金数据：天天基金网排行接口
# ═══════════════════════════════════════════
FUND_TYPES = {
    "gp":   ("001", "股票型", "股票"),
    "hh":   ("002", "混合型", "混合"),
    "zs":   ("003", "指数型", "指数"),
    "zq":   ("004", "债券型", "债券"),
    "qdii": ("005", "QDII",  "QDII"),
    "fof":  ("006", "FOF",   "FOF"),
}
PAGE_SIZE = 100
MAX_PAGES = 120
EM_REFERER = "https://fund.eastmoney.com/data/fundranking.html"


def _pct(v):
    """百分比数字（1.23=1.23%）转小数 0.0123。"""
    if v is None:
        return None
    try:
        return float(v) / 100
    except (ValueError, TypeError):
        return None


def fetch_fund_page(ft: str, page: int) -> tuple[list[str], int]:
    """抓取天天基金一页排行数据。"""
    params = {
        "op": "ph", "dt": "kf", "ft": ft, "rs": "", "gs": "0",
        "sc": "1nzf", "st": "desc",
        "sd": "2025-07-04", "ed": "2026-07-04",
        "qdii": "", "tabSubtype": ",,,,,",
        "pi": str(page), "pn": str(PAGE_SIZE), "dx": "1",
        "v": str(round(time.time() * 1000)),
    }
    url = "https://fund.eastmoney.com/data/rankhandler.aspx?" + urllib.parse.urlencode(params)
    text = _fetch(url, referer=EM_REFERER)
    m_total = re.search(r"allRecords:(\d+)", text)
    total = int(m_total.group(1)) if m_total else 0
    m_datas = re.search(r"datas:\[(.*?)\]\s*,\s*allRecords", text, re.DOTALL)
    if not m_datas:
        return [], total
    items = re.findall(r'"([^"]+)"', m_datas.group(1))
    return items, total


def parse_fund_row(raw: str, ft_code: str, ft_name: str, ft_kw: str) -> tuple | None:
    """解析天天基金数据行为 MySQL fund 表 tuple。"""
    cols = raw.split(",")
    if len(cols) < 16:
        return None

    def _f(idx):
        if idx >= len(cols):
            return None
        v = cols[idx].strip()
        if not v or v == "--":
            return None
        try:
            return float(v)
        except ValueError:
            return None

    code, name = cols[0].strip(), cols[1].strip()
    if not code or not name:
        return None

    nav_date = cols[3].strip() if len(cols) > 3 else None
    nav = _f(4)
    daily_return = _pct(_f(6))
    one_year = _pct(_f(11))
    setup_return = _pct(_f(15))
    scale = _f(18)

    # 风险等级估算
    risk_map = {"001": (4, 5), "002": (3, 5), "003": (3, 5), "004": (1, 3), "005": (3, 5), "006": (2, 4)}
    risk_lo, risk_hi = risk_map.get(ft_code, (3, 4))
    if one_year is not None:
        if ft_code == "004":
            risk = 1 if one_year < 0.05 else (2 if one_year < 0.08 else 3)
        elif ft_code in ("001", "003"):
            risk = 5 if abs(one_year) > 0.25 else 4
        else:
            risk = (risk_lo + risk_hi) // 2
    else:
        risk = (risk_lo + risk_hi) // 2

    # 夏普简化估算
    sharpe = None
    if one_year is not None:
        vol_est = max(abs(one_year) * 0.7, 0.08)
        sharpe = round((one_year - 0.03) / vol_est, 2)

    return (
        code, name, ft_code, ft_name, None, None,
        risk, "1",
        cols[16].strip() if len(cols) > 16 else None,  # setup_date
        nav, nav_date, daily_return, one_year, setup_return,
        scale, nav_date,
        sharpe, None, None,
        None, None, None, None, None,
        f"https://fund.eastmoney.com/{code}.html",
        ft_kw,
    )


def sync_funds():
    """同步基金数据。"""
    log.info("=== [基金] 从天天基金网抓取 ===")
    grand_total = 0
    sql = """REPLACE INTO fund
      (fund_code, fund_name, fund_invest_type, invest_type_name, invest_subtag, industry_type,
       risk5_level, status, setup_date, nav, nav_date, daily_return, one_year_return, setup_return,
       net_asset, net_asset_update_date, sharpe, volatility, max_drawdown,
       return_quartile, volatility_quartile, drawdown_quartile, sharpe_quartile,
       return_rank_pct, url, keywords)
      VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)"""

    for ft, (ft_code, ft_name, ft_kw) in FUND_TYPES.items():
        log.info("  抓取类型: %s (%s)", ft_name, ft)
        seen: set[str] = set()
        rows: list[tuple] = []
        for page in range(1, MAX_PAGES + 1):
            try:
                items, total = fetch_fund_page(ft, page)
                if not items:
                    break
                for raw in items:
                    row = parse_fund_row(raw, ft_code, ft_name, ft_kw)
                    if row and row[0] not in seen:
                        seen.add(row[0])
                        rows.append(row)
                log.info("    page %d: 累计 %d / 总计 %d", page, len(seen), total)
                if page * PAGE_SIZE >= total:
                    break
                time.sleep(0.5)
            except Exception as e:  # noqa: BLE001
                log.warning("    page %d 失败: %s", page, e)
                time.sleep(2)
                if page > 3:
                    break

        if rows:
            BATCH = 300
            written = 0
            for i in range(0, len(rows), BATCH):
                written += db.executemany(sql, rows[i:i + BATCH])
            grand_total += written
            log.info("  %s 写入 %d 条", ft_name, written)

    cnt = db.query_one("SELECT COUNT(*) AS c FROM fund")["c"]
    log.info("=== [基金] 完成，共写入 %d 条，当前 %d 条 ===", grand_total, cnt)


# ═══════════════════════════════════════════
#  2. 财经资讯：东方财富搜索接口
# ═══════════════════════════════════════════
NEWS_KEYWORDS = [
    "基金", "A股", "港股", "美股", "债券", "利率", "降准", "通胀", "GDP",
    "新能源", "半导体", "医药", "消费", "白酒", "银行", "券商", "地产", "黄金",
    "创业板", "科创板", "沪深300", "中证500", "QDII", "ETF", "指数基金",
    "公募", "私募", "养老", "分红", "定投", "基金经理",
]
NEWS_PAGE_SIZE = 20
NEWS_MAX_PAGES = 3  # 每个关键词最多3页=60条


def fetch_news_page(keyword: str, page: int) -> list[dict]:
    """从东方财富搜索接口抓取一页资讯。"""
    param = {
        "uid": "",
        "keyword": keyword,
        "type": ["cmsArticleWebOld"],
        "client": "web",
        "clientType": "web",
        "clientVersion": "curr",
        "param": {
            "cmsArticleWebOld": {
                "searchScope": "default",
                "sort": "default",
                "pageIndex": page,
                "pageSize": NEWS_PAGE_SIZE,
                "preTag": "",
                "postTag": "",
            }
        },
    }
    encoded = urllib.parse.quote(json.dumps(param, ensure_ascii=False))
    url = f"https://search-api-web.eastmoney.com/search/jsonp?cb=jQuery&param={encoded}"
    text = _fetch(url, referer="https://so.eastmoney.com/")

    m = re.search(r"jQuery\((.*)\)", text, re.DOTALL)
    if not m:
        return []
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return []
    result = data.get("result") or {}
    return result.get("cmsArticleWebOld") or []


def sync_news():
    """同步资讯数据。"""
    log.info("=== [资讯] 从东方财富抓取 ===")
    seen_titles: set[str] = set()
    rows: list[tuple] = []

    for kw in NEWS_KEYWORDS:
        for page in range(1, NEWS_MAX_PAGES + 1):
            try:
                items = fetch_news_page(kw, page)
                if not items:
                    break
                for item in items:
                    title = (item.get("title") or "").replace("<em>", "").replace("</em>", "").strip()
                    if not title or title in seen_titles:
                        continue
                    seen_titles.add(title)
                    summary = (item.get("content") or "").replace("<em>", "").replace("</em>", "")
                    rows.append((
                        title[:500],
                        summary[:2000],
                        item.get("mediaName"),
                        item.get("url"),
                        item.get("date"),
                        kw,  # category
                        kw,  # keyword
                    ))
                log.info("  [%s] page %d 累计 %d", kw, page, len(rows))
                time.sleep(0.3)
            except Exception as e:  # noqa: BLE001
                log.warning("  [%s] page %d 失败: %s", kw, page, e)
                break

    # 清空重写
    db.execute("TRUNCATE TABLE news")
    sql = """INSERT INTO news (title, summary, source, url, publish_time, category, keyword)
             VALUES (%s,%s,%s,%s,%s,%s,%s)"""
    written = db.executemany(sql, rows) if rows else 0
    log.info("=== [资讯] 完成，共写入 %d 条 ===", written)


# ═══════════════════════════════════════════
#  3. 市场行情：新浪财经实时指数
# ═══════════════════════════════════════════
# 主要股指（代码 → 中文名）
MARKET_INDICES = {
    "sh000001": "上证指数",
    "sh000300": "沪深300",
    "sh000905": "中证500",
    "sh000016": "上证50",
    "sh000688": "科创50",
    "sz399001": "深证成指",
    "sz399006": "创业板指",
    "sz399005": "中小100",
}


def fetch_market_quotes() -> list[dict]:
    """从新浪财经抓取主要股指实时行情。"""
    codes = list(MARKET_INDICES.keys())
    url = f"https://hq.sinajs.cn/list={','.join(codes)}"
    text = _fetch(url, referer="https://finance.sina.com.cn", encoding="gbk")

    results = []
    for line in text.strip().split("\n"):
        if "=" not in line:
            continue
        m = re.search(r'hq_str_(\w+)="(.*)"', line)
        if not m:
            continue
        code, raw = m.group(1), m.group(2)
        if not raw:
            continue
        cols = raw.split(",")
        if len(cols) < 32:
            continue
        name = cols[0]
        try:
            open_p = float(cols[1]) if cols[1] else None
            pre_close = float(cols[2]) if cols[2] else None
            price = float(cols[3]) if cols[3] else None
            high = float(cols[4]) if cols[4] else None
            low = float(cols[5]) if cols[5] else None
            volume = float(cols[8]) if cols[8] else None
            amount = float(cols[9]) if cols[9] else None
            change_pct = (price - pre_close) / pre_close if price and pre_close and pre_close != 0 else None
        except (ValueError, IndexError):
            continue

        results.append({
            "index_code": code,
            "name": MARKET_INDICES.get(code, name),
            "price": price,
            "open_price": open_p,
            "pre_close": pre_close,
            "high": high,
            "low": low,
            "change_pct": change_pct,
            "volume": volume,
            "amount": amount,
            "trade_date": cols[30] if len(cols) > 30 else None,
            "trade_time": cols[31] if len(cols) > 31 else None,
        })
    return results


def sync_market():
    """同步市场行情。"""
    log.info("=== [行情] 从新浪财经抓取 ===")
    try:
        quotes = fetch_market_quotes()
    except Exception as e:  # noqa: BLE001
        log.error("  抓取失败: %s", e)
        return

    if not quotes:
        log.warning("  未获取到行情数据")
        return

    # 保留之前 yingmi 的估值温度数据（如果有）
    # 这里直接 REPLACE 写入
    sql = """REPLACE INTO market_index
      (index_code, name, price, open_price, pre_close, high, low,
       change_pct, volume, amount, trade_date, trade_time)
      VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)"""
    rows = [
        (q["index_code"], q["name"], q["price"], q["open_price"], q["pre_close"],
         q["high"], q["low"], q["change_pct"], q["volume"], q["amount"],
         q["trade_date"], q["trade_time"])
        for q in quotes
    ]
    written = db.executemany(sql, rows)
    log.info("  写入 %d 条行情", written)
    for q in quotes:
        pct = f"{q['change_pct']*100:+.2f}%" if q["change_pct"] is not None else "--"
        log.info("    %s: %s  %s", q["name"], q["price"], pct)
    log.info("=== [行情] 完成 ===")


# ═══════════════════════════════════════════
#  入口
# ═══════════════════════════════════════════
def main():
    import argparse
    parser = argparse.ArgumentParser(description="网页爬虫数据同步")
    parser.add_argument("target", nargs="?", default="all", choices=["all", "funds", "news", "market"])
    args = parser.parse_args()

    log.info("同步目标: %s", args.target)
    if args.target in ("all", "funds"):
        sync_funds()
    if args.target in ("all", "news"):
        sync_news()
    if args.target in ("all", "market"):
        sync_market()

    # 汇总
    for tbl in ("fund", "news", "market_index"):
        cnt = db.query_one(f"SELECT COUNT(*) AS c FROM {tbl}")["c"]
        log.info("表 %s: %d 条", tbl, cnt)


if __name__ == "__main__":
    import os
    os.environ.setdefault("MYSQL_PASSWORD", "lb011127")
    main()
