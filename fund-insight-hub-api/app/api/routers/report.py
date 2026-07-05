"""AI 投资组合分析报告路由。"""
from __future__ import annotations

import logging
from datetime import datetime

from fastapi import APIRouter, Depends, Request
from pydantic import ValidationError

from app.core.deps import get_optional_user
from app.schemas.models import PortfolioRequest, ApiResponse
from app.services.ai_report import generate_portfolio_report

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/report", tags=["report"])


@router.post("/generate", summary="生成 AI 投资组合分析报告")
async def generate_report(
    request: Request,
    current_user: dict | None = Depends(get_optional_user),
) -> ApiResponse:
    """基于用户持仓，调用 GLM-5.2 生成专业分析报告。"""
    raw_body = await request.body()
    import json as _json

    try:
        payload = _json.loads(raw_body)
    except Exception as e:
        logger.warning("report/generate JSON 解析失败: %s | body=%s", e, raw_body[:500])
        return ApiResponse(code=400, message=f"请求体不是合法 JSON: {e}", data=None)

    try:
        req = PortfolioRequest(**payload)
    except ValidationError as e:
        logger.warning(
            "report/generate 校验失败: %s | payload=%s",
            e.json(),
            _json.dumps(payload, ensure_ascii=False)[:800],
        )
        return ApiResponse(code=422, message="请求参数校验失败", data={"errors": e.errors()})

    holdings = [{"code": h.code, "amount": h.amount, "name": h.name} for h in req.holdings]
    try:
        report = await generate_portfolio_report(holdings)
    except Exception as e:  # noqa: BLE001
        return ApiResponse(code=500, message=f"报告生成失败: {e}", data=None)

    history_id: int | None = None
    # 仅当用户已登录时保存历史
    if current_user is not None:
        try:
            history_id = await _save_report_history(
                user_id=current_user["id"],
                report=report,
                holdings=holdings,
            )
        except Exception:
            # 保存历史失败不应影响主流程
            history_id = None

    # 返回里追加 history_id（不破坏原有 report 字段）
    return ApiResponse(data={**report, "history_id": history_id} if isinstance(report, dict) else report)


async def _save_report_history(
    *, user_id: int, report: dict, holdings: list[dict]
) -> int | None:
    """把生成的报告保存到 report_history，返回新 id。

    - title：组合分析报告 YYYY-MM-DD HH:MM
    - summary：取 report 顶层 summary 前 200 字
    """
    import json

    import aiomysql

    from app.core.db import get_async_pool

    title = "组合分析报告 " + datetime.now().strftime("%Y-%m-%d %H:%M")
    raw_summary = ""
    if isinstance(report, dict):
        raw_summary = str(report.get("summary") or "")
    summary = raw_summary[:200]

    report_json = json.dumps(report, ensure_ascii=False)
    holdings_json = json.dumps(holdings, ensure_ascii=False)

    pool = await get_async_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "INSERT INTO report_history "
                "(user_id, title, summary, report_json, holdings_json) "
                "VALUES (%s, %s, %s, %s, %s)",
                (user_id, title, summary, report_json, holdings_json),
            )
            return cur.lastrowid
