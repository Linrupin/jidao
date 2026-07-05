"""AI 报告历史路由（按用户隔离）。

前缀 /api/my/report：
- GET    /api/my/report          列出当前用户所有报告（不含完整 JSON）
- GET    /api/my/report/{id}     获取单条报告完整内容
- POST   /api/my/report          保存一条报告
- DELETE /api/my/report/{id}     删除一条报告（校验归属）
"""
from __future__ import annotations

import json
from typing import Any

import aiomysql

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.db import async_query_all, async_query_one, get_async_pool
from app.core.deps import get_current_user
from app.schemas.models import ApiResponse

router = APIRouter(prefix="/my/report", tags=["my-report"])


# ─── 请求模型 ─────────────────────────────────────────────
class SaveReportRequest(BaseModel):
    title: str = Field("", max_length=255)
    summary: str | None = None
    report: Any = Field(..., description="PortfolioDiagnosis 完整 JSON 对象")
    holdings: list[Any] | None = None


# ─── 路由 ─────────────────────────────────────────────────
@router.get("", summary="列出当前用户的报告历史")
async def list_reports(current: dict = Depends(get_current_user)) -> ApiResponse:
    """返回当前用户所有报告的概要列表 + 总数。"""
    user_id = current["id"]
    rows = await async_query_all(
        "SELECT id, title, summary, created_at FROM report_history "
        "WHERE user_id=%s ORDER BY created_at DESC",
        (user_id,),
    )
    items = [
        {
            "id": r["id"],
            "title": r["title"],
            "summary": r["summary"],
            "created_at": r["created_at"].strftime("%Y-%m-%d %H:%M:%S")
            if r.get("created_at")
            else None,
        }
        for r in rows
    ]
    return ApiResponse(data={"items": items, "total": len(items)})


@router.get("/{report_id}", summary="获取单条报告完整内容")
async def get_report(
    report_id: int, current: dict = Depends(get_current_user)
) -> ApiResponse:
    """返回单条报告的完整 JSON。校验归属，非本人返回 404。"""
    user_id = current["id"]
    row = await async_query_one(
        "SELECT id, user_id, title, summary, report_json, holdings_json, created_at "
        "FROM report_history WHERE id=%s LIMIT 1",
        (report_id,),
    )
    if not row or row["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="报告不存在或无权访问",
        )

    try:
        report_obj = json.loads(row["report_json"]) if row.get("report_json") else None
    except (TypeError, ValueError):
        report_obj = None

    try:
        holdings_obj = (
            json.loads(row["holdings_json"]) if row.get("holdings_json") else None
        )
    except (TypeError, ValueError):
        holdings_obj = None

    return ApiResponse(
        data={
            "id": row["id"],
            "title": row["title"],
            "summary": row["summary"],
            "created_at": row["created_at"].strftime("%Y-%m-%d %H:%M:%S")
            if row.get("created_at")
            else None,
            "report": report_obj,
            "holdings": holdings_obj,
        }
    )


@router.post("", summary="保存一条报告历史")
async def save_report(
    req: SaveReportRequest, current: dict = Depends(get_current_user)
) -> ApiResponse:
    """保存报告历史。report_json 与 holdings_json 用 json.dumps 存储。"""
    user_id = current["id"]
    report_json = json.dumps(req.report, ensure_ascii=False)
    holdings_json = (
        json.dumps(req.holdings, ensure_ascii=False) if req.holdings is not None else None
    )

    pool = await get_async_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "INSERT INTO report_history "
                "(user_id, title, summary, report_json, holdings_json) "
                "VALUES (%s, %s, %s, %s, %s)",
                (user_id, req.title, req.summary, report_json, holdings_json),
            )
            new_id = cur.lastrowid

    return ApiResponse(data={"id": new_id})


@router.delete("/{report_id}", summary="删除一条报告")
async def delete_report(
    report_id: int, current: dict = Depends(get_current_user)
) -> ApiResponse:
    """删除报告；校验归属，非本人返回 404。"""
    user_id = current["id"]
    row = await async_query_one(
        "SELECT id, user_id FROM report_history WHERE id=%s LIMIT 1",
        (report_id,),
    )
    if not row or row["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="报告不存在或无权访问",
        )

    pool = await get_async_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "DELETE FROM report_history WHERE id=%s AND user_id=%s",
                (report_id, user_id),
            )

    return ApiResponse(data={"ok": True})
