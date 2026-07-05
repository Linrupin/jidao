"""资讯与市场路由：优先读 MySQL，回退 yingmi MCP。"""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.schemas.models import NewsSearchRequest, ApiResponse
from app.services import content_repo
from app.services.yingmi import call_mcp, safe_call_mcp, YingmiError

router = APIRouter(tags=["content"])


@router.get("/news/search", summary="财经资讯搜索（MySQL）")
async def news_search(
    keyword: str | None = Query(None),
    category: str | None = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
) -> ApiResponse:
    """从 MySQL 查询资讯（数据由同步脚本写入）。"""
    try:
        data = await content_repo.search_news(
            keyword=keyword, category=category, page=page, size=size
        )
        return ApiResponse(data=data)
    except Exception as e:  # noqa: BLE001
        return ApiResponse(code=500, message=f"MySQL 查询失败：{e}", data=None)


@router.post("/news/search-mcp", summary="财经资讯搜索（回退 yingmi 实时）")
async def news_search_mcp(req: NewsSearchRequest) -> ApiResponse:
    """实时从 yingmi 拉取资讯（备用，数据更新）。"""
    payload: dict = {"page": req.page, "size": req.size}
    if req.keyword:
        payload["keyword"] = req.keyword
    if req.startDate:
        payload["startTime"] = req.startDate
    if req.endDate:
        payload["endTime"] = req.endDate
    try:
        data = await call_mcp("SearchFinancialNews", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.get("/news/categories", summary="资讯分类列表")
async def news_categories() -> ApiResponse:
    try:
        data = await content_repo.get_categories()
        return ApiResponse(data=data)
    except Exception as e:  # noqa: BLE001
        return ApiResponse(code=500, message=str(e), data=None)


@router.get("/news/hot-topics", summary="热点话题（yingmi 实时）")
async def hot_topics(size: int = Query(10, ge=1, le=50)) -> ApiResponse:
    try:
        data = await call_mcp("SearchHotTopic", {"size": size})
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.get("/market/quotations", summary="市场估值温度（MySQL）")
async def quotations() -> ApiResponse:
    """从 MySQL 读市场估值温度数据。"""
    try:
        items = await content_repo.get_market_indices()
        if items:
            return ApiResponse(data={"items": items})
    except Exception:  # noqa: BLE001
        pass
    # 回退 yingmi
    try:
        data = await call_mcp("GetLatestQuotations", {})
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)
