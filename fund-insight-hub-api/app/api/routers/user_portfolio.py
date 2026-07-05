"""用户持仓路由（按用户隔离）。

前缀 /api/my/portfolio：
- GET  /api/my/portfolio   获取当前用户持仓（按 code 排序）
- POST /api/my/portfolio   全量替换当前用户持仓（先清空再批量插入，事务原子）
"""
from __future__ import annotations

import aiomysql

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.db import async_query_all, get_async_pool
from app.core.deps import get_current_user
from app.schemas.models import ApiResponse

router = APIRouter(prefix="/my/portfolio", tags=["my-portfolio"])


# ─── 请求模型 ─────────────────────────────────────────────
class PortfolioHoldingItem(BaseModel):
    code: str = Field(..., min_length=1, max_length=32)
    name: str = Field("", max_length=128)
    amount: float = Field(0.0, ge=0)


class UpsertPortfolioRequest(BaseModel):
    holdings: list[PortfolioHoldingItem] = Field(default_factory=list)


# ─── 路由 ─────────────────────────────────────────────────
@router.get("", summary="获取当前用户持仓")
async def get_portfolio(current: dict = Depends(get_current_user)) -> ApiResponse:
    """查询 user_portfolio 表中该用户的所有持仓，按 code 升序。"""
    user_id = current["id"]
    rows = await async_query_all(
        "SELECT code, name, amount FROM user_portfolio WHERE user_id=%s ORDER BY code ASC",
        (user_id,),
    )
    holdings = [
        {"code": r["code"], "name": r["name"], "amount": float(r["amount"])}
        for r in rows
    ]
    return ApiResponse(data={"holdings": holdings})


@router.post("", summary="全量替换当前用户持仓")
async def upsert_portfolio(
    req: UpsertPortfolioRequest,
    current: dict = Depends(get_current_user),
) -> ApiResponse:
    """事务原子地替换用户持仓：
    1. DELETE FROM user_portfolio WHERE user_id=%s
    2. 批量 INSERT
    任一步失败整体回滚。
    """
    user_id = current["id"]
    pool = await get_async_pool()
    async with pool.acquire() as conn:
        # 关闭 autocommit 以开启事务
        await conn.begin()
        try:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(
                    "DELETE FROM user_portfolio WHERE user_id=%s", (user_id,)
                )
                if req.holdings:
                    rows = [
                        (user_id, h.code, h.name or "", float(h.amount))
                        for h in req.holdings
                    ]
                    await cur.executemany(
                        "INSERT INTO user_portfolio (user_id, code, name, amount) "
                        "VALUES (%s, %s, %s, %s)",
                        rows,
                    )
            await conn.commit()
        except Exception:
            await conn.rollback()
            raise

    return ApiResponse(data={"ok": True})
