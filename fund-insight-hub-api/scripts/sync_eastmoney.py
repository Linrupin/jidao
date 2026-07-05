"""从天天基金网批量抓取真实基金数据写入 MySQL。

正确的接口 URL（从浏览器网络请求中发现）：
  https://fund.eastmoney.com/data/rankhandler.aspx
  参数：op=ph&dt=kf&ft={类型}&sc=1nzf&st=desc&pi={页}&pn={每页数}&dx=1
  必须带 Referer: https://fund.eastmoney.com/data/fundranking.html

基金类型(ft)与数量（实测 2026-07-04）：
  gp=股票型 1067, hh=混合型 8428, zs=指数型 4391, zq=债券型 4793,
  qdii=QDII 220, fof=FOF 982  合计约 19881 只

返回格式：var rankData = {datas:["code,name,..."], allRecords:NNN}
"""
from __future__ import annotations

import logging
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core import db  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("eastmoney")

# 基金类型: ft代码 -> (invest_type_code, invest_type_name, keyword)
FUND_TYPES = {
    "gp":   ("001", "股票型", "股票"),
    "hh":   ("002", "混合型", "混合"),
    "zs":   ("003", "指数型", "指数"),
    "zq":   ("004", "债券型", "债券"),
    "qdii": ("005", "QDII",  "QDII"),
    "fof":  ("006", "FOF",   "FOF"),
}

PAGE_SIZE = 100
MAX_PAGES = 120  # 每类最多120页=12000只（足够覆盖最大类型8428只）

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
REFERER = "https://fund.eastmoney.com/data/fundranking.html"


def fetch_rank(ft: str, page: int) -> tuple[list[str], int]:
    """抓取一页基金排行，返回 (数据行列表, 总记录数)。"""
    params = {
        "op": "ph",
        "dt": "kf",
        "ft": ft,
        "rs": "",
        "gs": "0",
        "sc": "1nzf",   # 按近1年收益排序
        "st": "desc",
        "sd": "2025-07-04",
        "ed": "2026-07-04",
        "qdii": "",
        "tabSubtype": ",,,,,",
        "pi": str(page),
        "pn": str(PAGE_SIZE),
        "dx": "1",
        "v": str(round(time.time() * 1000)),
    }
    url = "https://fund.eastmoney.com/data/rankhandler.aspx?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": REFERER})
    with urllib.request.urlopen(req, timeout=20) as resp:
        text = resp.read().decode("utf-8", errors="replace")

    # 提取 allRecords
    m_total = re.search(r"allRecords:(\d+)", text)
    total = int(m_total.group(1)) if m_total else 0

    # 提取 datas 数组
    m_datas = re.search(r"datas:\[(.*?)\]\s*,\s*allRecords", text, re.DOTALL)
    if not m_datas:
        return [], total
    raw = m_datas.group(1)
    items = re.findall(r'"([^"]+)"', raw)
    return items, total


def parse_row(raw: str, ft_code: str, ft_name: str, ft_keyword: str) -> tuple | None:
    """解析天天基金的一条数据（逗号分隔）为 MySQL fund 表的 tuple。

    字段顺序（dt=kf, sc=1nzf）：
      0:code, 1:name, 2:pinyin, 3:net_date(YYYY-MM-DD),
      4:nav(单位净值), 5:total_nav(累计净值),
      6:daily_rate, 7:week, 8:month1, 9:month3, 10:month6,
      11:year1(近1年), 12:year2(近2年), 13:year3(近3年),
      14:ytd(今年来), 15:setup(成立来),
      16:setup_date, 17:fund_type(1=开放式),
      18:scale(规模亿元), 19:fee(手续费), 20:fee_discount(折扣),
      ...
    """
    cols = raw.split(",")
    if len(cols) < 16:
        return None

    def _f(idx) -> float | None:
        if idx >= len(cols):
            return None
        v = cols[idx].strip()
        if not v or v == "--" or v == "":
            return None
        try:
            return float(v)
        except ValueError:
            return None

    code = cols[0].strip()
    name = cols[1].strip()
    if not code or not name:
        return None

    nav_date = cols[3].strip() if len(cols) > 3 else None
    nav = _f(4)
    daily_return = _pct(_f(6))    # 日增长率
    one_year = _pct(_f(11))       # 近1年
    setup_return = _pct(_f(15))   # 成立来
    scale = _f(18)               # 规模（亿元）

    # 近2年/近3年用于计算年化波动/夏普（简化估算）
    year2 = _pct(_f(12))
    year3 = _pct(_f(13))

    # 简化风险等级估算（基于类型 + 波动）
    risk_map = {"001": (4, 5), "002": (3, 5), "003": (3, 5), "004": (1, 3), "005": (3, 5), "006": (2, 4)}
    risk_lo, risk_hi = risk_map.get(ft_code, (3, 4))
    # 用近1年波动粗估风险
    if one_year is not None:
        if ft_code == "004":  # 债券型
            risk = 1 if one_year < 0.05 else (2 if one_year < 0.08 else 3)
        elif ft_code in ("001", "003"):
            risk = 5 if abs(one_year or 0) > 0.25 else 4
        else:
            risk = (risk_lo + risk_hi) // 2
    else:
        risk = (risk_lo + risk_hi) // 2

    # 夏普简化估算: (年化收益 - 3%无风险) / 年化波动
    # 年化波动用近1年收益绝对值近似（粗糙但合理）
    sharpe = None
    if one_year is not None:
        vol_est = max(abs(one_year) * 0.7, 0.08)
        sharpe = round((one_year - 0.03) / vol_est, 2)

    return (
        code,
        name,
        ft_code,
        ft_name,
        None,            # invest_subtag
        None,            # industry_type
        risk,
        "1",             # status=正常
        cols[16].strip() if len(cols) > 16 else None,  # setup_date
        nav,
        nav_date,
        daily_return,
        one_year,
        setup_return,
        scale,           # net_asset（亿元）
        nav_date,        # net_asset_update_date
        sharpe,
        None,            # volatility
        None,            # max_drawdown
        None, None, None, None,  # 四分位
        None,            # rank_pct
        f"https://fund.eastmoney.com/{code}.html",
        ft_keyword,
    )


def _pct(v: float | None) -> float | None:
    """天天基金返回的收益率是百分比数字（1.23=1.23%），转成小数 0.0123。"""
    if v is None:
        return None
    return v / 100


def sync_from_eastmoney():
    log.info("=== 从天天基金网抓取真实基金数据 ===")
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
        seen_codes: set[str] = set()
        rows: list[tuple] = []
        for page in range(1, MAX_PAGES + 1):
            try:
                items, total = fetch_rank(ft, page)
                if not items:
                    log.info("    page %d 无数据，结束", page)
                    break
                page_count = 0
                for raw in items:
                    row = parse_row(raw, ft_code, ft_name, ft_kw)
                    if row and row[0] not in seen_codes:
                        seen_codes.add(row[0])
                        rows.append(row)
                        page_count += 1
                log.info("    page %d: 本页 %d 条，累计唯一 %d / 总计 %d", page, page_count, len(seen_codes), total)
                if page * PAGE_SIZE >= total:
                    break
                time.sleep(0.5)  # 礼貌限速
            except Exception as e:  # noqa: BLE001
                log.warning("    page %d 抓取失败: %s，跳过", page, e)
                time.sleep(2)
                # 连续失败则跳到下一个类型
                if page > 3:
                    break
                continue

        if rows:
            # 分批写入
            BATCH = 300
            type_written = 0
            for i in range(0, len(rows), BATCH):
                chunk = rows[i:i + BATCH]
                type_written += db.executemany(sql, chunk)
            grand_total += type_written
            log.info("  %s 写入 %d 条", ft_name, type_written)

    cnt = db.query_one("SELECT COUNT(*) AS c FROM fund")["c"]
    log.info("=== 天天基金抓取完成，共写入 %d 条，fund 表当前 %d 条 ===", grand_total, cnt)


if __name__ == "__main__":
    import os
    os.environ.setdefault("MYSQL_PASSWORD", "lb011127")
    sync_from_eastmoney()
