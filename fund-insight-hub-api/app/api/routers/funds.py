"""基金路由：优先读 MySQL（海量数据），回退 yingmi MCP。

funds/search  → MySQL（分页/筛选/排序，库内 1万+）
funds/detail  → MySQL 优先，回退 yingmi BatchGetFundsDetail
funds/performance → yingmi 实时（业绩分位数据量大不缓存）
funds/popular → MySQL（按近1年收益排序）
"""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.schemas.models import FundCodesRequest, ApiResponse
from app.services import fund_repo
from app.services.yingmi import call_mcp, safe_call_mcp, YingmiError

router = APIRouter(prefix="/funds", tags=["funds"])


@router.get("/search", summary="基金筛选搜索（MySQL，分页/多维筛选/排序）")
async def search(
    keyword: str | None = Query(None, description="基金代码或名称关键词"),
    type: str | None = Query(None, description="投资类型：stock/bond/mix/index/qdii/fof 或 001-006"),
    risk: str | None = Query(None, description="风险等级 1-5，支持多值如 1,2,3"),
    retMin: float | None = Query(None, description="近1年收益下限（百分比）"),
    retMax: float | None = Query(None, description="近1年收益上限（百分比）"),
    sort: str = Query("oneYearReturn", description="排序字段"),
    order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
) -> ApiResponse:
    """从 MySQL 查询基金库（数据由同步脚本批量写入）。

    收益率返回值已转为百分比（如 24.36 表示 24.36%）。
    """
    try:
        data = await fund_repo.search_funds(
            keyword=keyword, fund_type=type, risk=risk,
            ret_min=retMin, ret_max=retMax,
            sort=sort, order=order, page=page, size=size,
        )
        return ApiResponse(data=data)
    except Exception as e:  # noqa: BLE001
        return ApiResponse(code=500, message=f"MySQL 查询失败：{e}", data=None)


@router.post("/detail", summary="批量获取基金详情（MySQL 优先）")
async def detail(req: FundCodesRequest) -> ApiResponse:
    """优先从 MySQL 查，查不到的代码回退 yingmi。"""
    try:
        items = await fund_repo.get_funds_by_codes(req.codes)
        # MySQL 没覆盖的代码
        found = {it["code"] for it in items}
        missing = [c for c in req.codes if c not in found]
        if missing:
            mc_data = await safe_call_mcp(
                "BatchGetFundsDetail", {"fundCodes": missing}, []
            )
            for item in (mc_data if isinstance(mc_data, list) else []):
                d = (item.get("data") or {}).get("summary") or {}
                if d.get("fundCode"):
                    items.append({
                        "code": d["fundCode"],
                        "name": d.get("fundName"),
                        "nav": d.get("nav"),
                        "navDate": d.get("navDate"),
                        "url": d.get("url"),
                    })
        return ApiResponse(data={"items": items})
    except Exception as e:  # noqa: BLE001
        return ApiResponse(code=500, message=str(e), data=None)


@router.post("/performance", summary="批量获取基金业绩（yingmi 实时）")
async def performance(req: FundCodesRequest) -> ApiResponse:
    """业绩分位数据实时从 yingmi 拉取（每次最多 20 只）。"""
    try:
        data = await call_mcp("GetBatchFundPerformance", {"fundCodes": req.codes})
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.get("/popular", summary="热门基金（MySQL，按近1年收益排序）")
async def popular(limit: int = Query(10, ge=1, le=50)) -> ApiResponse:
    """从 MySQL 查热门基金。若库为空则回退 yingmi。"""
    try:
        items = await fund_repo.get_popular_funds(limit)
        if items:
            return ApiResponse(data={"items": items})
    except Exception:  # noqa: BLE001
        pass
    # 回退 yingmi
    popular_res = await safe_call_mcp("GetPopularFund", {}, {"fundCodes": []})
    codes = (popular_res.get("fundCodes") if isinstance(popular_res, dict) else []) or []
    if not codes:
        return ApiResponse(data={"items": []})
    detail_res = await safe_call_mcp("BatchGetFundsDetail", {"fundCodes": codes[:limit]}, [])
    items = [
        {"code": (d.get("data") or {}).get("summary", {}).get("fundCode"),
         "name": (d.get("data") or {}).get("summary", {}).get("fundName")}
        for d in (detail_res if isinstance(detail_res, list) else [])
    ]
    return ApiResponse(data={"items": items})
