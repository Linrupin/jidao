"""渲染路由：ECharts 图表 / HTML 转 PDF。"""
from __future__ import annotations

import json

from fastapi import APIRouter

from app.schemas.models import RenderEchartRequest, RenderPdfRequest, ApiResponse
from app.services.yingmi import call_mcp, YingmiError

router = APIRouter(prefix="/render", tags=["render"])


@router.post("/echart", summary="渲染 ECharts 图表为图片")
async def render_echart(req: RenderEchartRequest) -> ApiResponse:
    """调用 RenderEchart。

    ⚠️ option 必须是字符串（JSON.stringify），width/height 也是字符串。
    """
    option_str = (
        req.option
        if isinstance(req.option, str)
        else json.dumps(req.option, ensure_ascii=False)
    )
    payload = {
        "option": option_str,
        "width": str(req.width),
        "height": str(req.height),
    }
    try:
        data = await call_mcp("RenderEchart", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.post("/pdf", summary="HTML 转 PDF（返回 OSS URL，注意时效性）")
async def render_pdf(req: RenderPdfRequest) -> ApiResponse:
    """调用 RenderHtmlToPdf。"""
    payload = {
        "html": req.html,
        "format": req.format,
        "printBackground": req.printBackground,
    }
    try:
        data = await call_mcp("RenderHtmlToPdf", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)
