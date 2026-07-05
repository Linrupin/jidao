"""聚合所有路由。"""
from fastapi import APIRouter

from app.api.routers import (
    auth,
    content,
    funds,
    portfolio,
    render,
    report,
    report_history,
    user_portfolio,
)

api_router = APIRouter()
api_router.include_router(portfolio.router)
api_router.include_router(funds.router)
api_router.include_router(content.router)
api_router.include_router(render.router)
api_router.include_router(report.router)
# 用户系统相关路由
api_router.include_router(auth.router)
api_router.include_router(user_portfolio.router)
api_router.include_router(report_history.router)
