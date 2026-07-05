"""基金库 MySQL 查询服务。

提供分页 / 关键词 / 类型 / 风险 / 收益区间 / 排序等筛选。
"""
from __future__ import annotations

from typing import Any

from app.core import db

# 排序字段白名单（防 SQL 注入）
SORT_COLUMNS = {
    "oneYearReturn": "one_year_return",
    "sharpe": "sharpe",
    "maxDrawdown": "max_drawdown",
    "nav": "nav",
    "dailyReturn": "daily_return",
    "netAsset": None,  # 规模是字符串，特殊处理
}

# 投资类型代码映射（前端 type → fund_invest_type）
# 同时支持英文别名和直接传数字代码（001-006）
TYPE_CODE_MAP = {
    "stock": "001",
    "bond": "004",
    "mix": "002",
    "mixed": "002",
    "index": "003",
    "qdii": "005",
    "money": "006",
    "fof": "006",
    # 直接传数据库代码也支持
    "001": "001", "002": "002", "003": "003",
    "004": "004", "005": "005", "006": "006",
}


async def search_funds(
    keyword: str | None = None,
    fund_type: str | None = None,
    risk: str | int | None = None,
    ret_min: float | None = None,
    ret_max: float | None = None,
    sort: str = "oneYearReturn",
    order: str = "desc",
    page: int = 1,
    size: int = 20,
) -> dict:
    """从 MySQL 查询基金，返回 {total, page, size, items}。

    收益率在库里存的是小数（0.2436=24.36%），前端传的区间按百分比，
    所以 ret_min/ret_max 需要除以 100。

    fund_type 支持英文别名（stock/bond/mix/index/qdii）或直接传数据库代码（001-006）。
    risk 支持单值（3）或逗号分隔多值（"1,2,3"）。
    """
    where = ["1=1"]
    args: list[Any] = []

    if keyword:
        where.append("(fund_code LIKE %s OR fund_name LIKE %s OR keywords LIKE %s)")
        kw = f"%{keyword}%"
        args.extend([kw, kw, kw])
    if fund_type:
        # 支持小写英文 + 直接代码
        code = TYPE_CODE_MAP.get(fund_type) or TYPE_CODE_MAP.get(fund_type.lower() if fund_type else "")
        if code:
            where.append("fund_invest_type = %s")
            args.append(code)
    if risk is not None:
        # 支持单值或多值 "1,2,3"
        risk_str = str(risk)
        risk_vals = [int(r) for r in risk_str.split(",") if r.strip().isdigit() and 1 <= int(r.strip()) <= 5]
        if risk_vals:
            if len(risk_vals) == 1:
                where.append("risk5_level = %s")
                args.append(risk_vals[0])
            else:
                placeholders = ",".join(["%s"] * len(risk_vals))
                where.append(f"risk5_level IN ({placeholders})")
                args.extend(risk_vals)

    # 收益区间（百分比 → 小数）
    if ret_min is not None:
        where.append("one_year_return >= %s")
        args.append(ret_min / 100)
    if ret_max is not None:
        where.append("one_year_return < %s")
        args.append(ret_max / 100)

    where_sql = " AND ".join(where)

    # 排序
    sort_col = SORT_COLUMNS.get(sort)
    if sort_col is None:  # 不支持的排序字段用默认
        sort_col = "one_year_return"
    direction = "DESC" if order.lower() == "desc" else "ASC"
    # NULL 值排到最后
    order_sql = f"{sort_col} IS NULL, {sort_col} {direction}"

    # 总数
    total = await db.async_query_one(f"SELECT COUNT(*) AS c FROM fund WHERE {where_sql}", tuple(args))
    total = total["c"] if total else 0

    # 分页数据
    offset = (page - 1) * size
    rows = await db.async_query_all(
        f"""SELECT fund_code, fund_name, fund_invest_type, invest_type_name, invest_subtag,
                  industry_type, risk5_level, status, setup_date, nav, nav_date,
                  daily_return, one_year_return, setup_return, net_asset,
                  sharpe, volatility, max_drawdown, return_rank_pct, url, keywords
           FROM fund WHERE {where_sql}
           ORDER BY {order_sql}
           LIMIT %s OFFSET %s""",
        tuple(args) + (size, offset),
    )

    items = [_row_to_fund(r) for r in rows]
    return {"total": total, "page": page, "size": size, "items": items}


async def get_funds_by_codes(codes: list[str]) -> list[dict]:
    """按代码批量查（用于详情/业绩）。"""
    if not codes:
        return []
    placeholders = ",".join(["%s"] * len(codes))
    rows = await db.async_query_all(
        f"""SELECT * FROM fund WHERE fund_code IN ({placeholders})""",
        tuple(codes),
    )
    return [_row_to_fund(r) for r in rows]


async def get_popular_funds(limit: int = 10) -> list[dict]:
    """热门基金：按近1年收益降序取前 N（库内）。"""
    rows = await db.async_query_all(
        """SELECT fund_code, fund_name, invest_type_name, risk5_level, nav, nav_date,
                  one_year_return, sharpe, url
           FROM fund WHERE one_year_return IS NOT NULL
           ORDER BY one_year_return IS NULL, one_year_return DESC
           LIMIT %s""",
        (limit,),
    )
    return [_row_to_fund(r) for r in rows]


def _row_to_fund(r: dict) -> dict:
    """数据库行 → 前端友好的字段（收益率小数 → 百分比）。"""
    if not r:
        return {}
    return {
        "code": r.get("fund_code"),
        "name": r.get("fund_name"),
        "type": r.get("fund_invest_type"),
        "typeName": r.get("invest_type_name"),
        "subtag": r.get("invest_subtag"),
        "industry": r.get("industry_type"),
        "risk5Level": r.get("risk5_level"),
        "nav": _to_float(r.get("nav")),
        "navDate": r.get("nav_date"),
        "dailyReturn": _pct(r.get("daily_return")),
        "oneYearReturn": _pct(r.get("one_year_return")),
        "setupReturn": _pct(r.get("setup_return")),
        "netAsset": r.get("net_asset"),
        "sharpe": _to_float(r.get("sharpe")),
        "volatility": _pct(r.get("volatility")),
        "maxDrawdown": _pct(r.get("max_drawdown")),
        "rankPct": _pct(r.get("return_rank_pct")),
        "url": r.get("url"),
        "keywords": r.get("keywords"),
    }


def _pct(v) -> float | None:
    """小数 → 百分比。0.2436 → 24.36"""
    if v is None:
        return None
    try:
        return round(float(v) * 100, 2)
    except (ValueError, TypeError):
        return None


def _to_float(v) -> float | None:
    if v is None:
        return None
    try:
        return float(v)
    except (ValueError, TypeError):
        return None
