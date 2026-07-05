"""组合分析路由：诊断 / 资产大类 / 相关性 / 回测。"""
from __future__ import annotations

from fastapi import APIRouter

from app.schemas.models import (
    FundCodesRequest,
    PortfolioRequest,
    ApiResponse,
)
from app.services.yingmi import call_mcp, YingmiError

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


@router.post("/diagnose", summary="组合诊断（雷达评分+回测+建议）")
async def diagnose(req: PortfolioRequest) -> ApiResponse:
    """调用 DiagnoseFundPortfolio —— 字段名 fundList（不是 funds）。"""
    payload = {
        "fundList": [
            {"fundCode": h.code, "amount": h.amount}
            for h in req.holdings
        ]
    }
    try:
        data = await call_mcp("DiagnoseFundPortfolio", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.post("/asset-class", summary="资产大类分布")
async def asset_class(req: PortfolioRequest) -> ApiResponse:
    """调用 GetFundAssetClassAnalysis —— 字段名 holdingList。"""
    payload = {
        "holdingList": [
            {"fundCode": h.code, "amount": h.amount}
            for h in req.holdings
        ]
    }
    try:
        data = await call_mcp("GetFundAssetClassAnalysis", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.post("/correlation", summary="基金相关性矩阵")
async def correlation(req: FundCodesRequest) -> ApiResponse:
    """调用 GetFundsCorrelation —— 字段名 fundCodes。"""
    try:
        data = await call_mcp("GetFundsCorrelation", {"fundCodes": req.codes})
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)


@router.post("/backtest", summary="组合历史回测")
async def backtest(req: PortfolioRequest) -> ApiResponse:
    """调用 GetFundsBackTest —— 入参 fundList。"""
    payload = {
        "fundList": [
            {"fundCode": h.code, "amount": h.amount}
            for h in req.holdings
        ]
    }
    try:
        data = await call_mcp("GetFundsBackTest", payload)
        return ApiResponse(data=data)
    except YingmiError as e:
        return ApiResponse(code=500, message=str(e), data=None)
