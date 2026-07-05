"""Pydantic 数据模型 —— 请求入参与响应输出。"""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


# ─── 通用 ──────────────────────────────────────────────
class ApiResponse(BaseModel):
    """统一响应包装。"""
    code: int = 0  # 0=成功，非 0=业务错误
    message: str = "ok"
    data: Any | None = None


class ErrorResponse(BaseModel):
    detail: str
    tool: str | None = None


# ─── 持仓 / 组合 ───────────────────────────────────────
class HoldingItem(BaseModel):
    code: str = Field(..., description="基金代码，如 001606")
    name: str | None = None
    amount: float = Field(..., gt=0, description="持有金额（元）")


class PortfolioRequest(BaseModel):
    """组合诊断 / 资产分析 / 回测的通用入参。"""
    holdings: list[HoldingItem] = Field(..., min_length=1)


class FundCodesRequest(BaseModel):
    """按基金代码批量查询（相关性 / 业绩 / 详情）。"""
    codes: list[str] = Field(..., min_length=1, max_length=20)


# ─── 基金筛选 ──────────────────────────────────────────
class FundSearchRequest(BaseModel):
    keyword: str | None = None
    sortField: str | None = Field(None, description="如 oneYearReturn / sharpe / maxDrawdown")
    sortOrder: Literal["asc", "desc"] | None = "desc"
    page: int = Field(1, ge=1)
    size: int = Field(20, ge=1, le=20, description="每次最多 20 条")


# ─── 资讯 ──────────────────────────────────────────────
class NewsSearchRequest(BaseModel):
    keyword: str | None = None
    startDate: str | None = Field(None, description="YYYY-MM-DD")
    endDate: str | None = Field(None, description="YYYY-MM-DD")
    page: int = Field(1, ge=1)
    size: int = Field(20, ge=1, le=50)


class HotTopicRequest(BaseModel):
    size: int = Field(10, ge=1, le=50)


# ─── 渲染 ──────────────────────────────────────────────
class RenderEchartRequest(BaseModel):
    option: str | dict = Field(..., description="ECharts option，字符串或对象均可")
    width: str = "800"
    height: str = "400"


class RenderPdfRequest(BaseModel):
    html: str
    format: str = "A4"
    printBackground: bool = True
