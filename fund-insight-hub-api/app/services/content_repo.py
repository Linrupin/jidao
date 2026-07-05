"""资讯 / 市场行情 MySQL 查询服务。"""
from __future__ import annotations

from app.core import db


async def search_news(
    keyword: str | None = None,
    category: str | None = None,
    page: int = 1,
    size: int = 20,
) -> dict:
    where = ["1=1"]
    args: list = []
    if keyword:
        where.append("(title LIKE %s OR summary LIKE %s)")
        kw = f"%{keyword}%"
        args.extend([kw, kw])
    if category and category != "全部":
        where.append("category = %s")
        args.append(category)
    where_sql = " AND ".join(where)

    total = await db.async_query_one(f"SELECT COUNT(*) AS c FROM news WHERE {where_sql}", tuple(args))
    total = total["c"] if total else 0

    offset = (page - 1) * size
    rows = await db.async_query_all(
        f"""SELECT id, title, summary, source, url, publish_time, category
            FROM news WHERE {where_sql}
            ORDER BY publish_time DESC, id DESC LIMIT %s OFFSET %s""",
        tuple(args) + (size, offset),
    )
    items = [
        {
            "id": r["id"],
            "title": r["title"],
            "summary": r.get("summary"),
            "source": r.get("source"),
            "url": r.get("url"),
            "publishTime": r.get("publish_time"),
            "category": r.get("category"),
        }
        for r in rows
    ]
    return {"total": total, "page": page, "size": size, "items": items}


async def get_categories() -> list[dict]:
    """所有资讯分类（去重计数）。"""
    rows = await db.async_query_all(
        """SELECT category, COUNT(*) AS c FROM news
           WHERE category IS NOT NULL GROUP BY category ORDER BY c DESC"""
    )
    return [{"name": r["category"], "count": r["c"]} for r in rows]


async def get_market_indices() -> list[dict]:
    """主要股指实时行情（来自新浪财经爬虫）。"""
    rows = await db.async_query_all(
        """SELECT index_code, name, price, open_price, pre_close, high, low,
                  change_pct, volume, amount, trade_date, trade_time,
                  temperature, rating, rating_text, description
           FROM market_index ORDER BY index_code"""
    )
    out = []
    for r in rows:
        out.append({
            "code": r.get("index_code"),
            "name": r.get("name"),
            "price": _f(r.get("price")),
            "openPrice": _f(r.get("open_price")),
            "preClose": _f(r.get("pre_close")),
            "high": _f(r.get("high")),
            "low": _f(r.get("low")),
            "changePct": _pct(r.get("change_pct")),
            "volume": _f(r.get("volume")),
            "amount": _f(r.get("amount")),
            "tradeDate": r.get("trade_date"),
            "tradeTime": r.get("trade_time"),
            # 估值温度（可选，yingmi 数据）
            "temperature": _f(r.get("temperature")),
            "rating": r.get("rating"),
            "ratingText": r.get("rating_text"),
            "description": r.get("description"),
        })
    return out


def _f(v):
    """转 float。"""
    if v is None:
        return None
    try:
        return float(v)
    except (ValueError, TypeError):
        return None


def _pct(v):
    """小数转百分比。"""
    if v is None:
        return None
    try:
        return round(float(v) * 100, 2)
    except (ValueError, TypeError):
        return None
