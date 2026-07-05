"""FastAPI 应用入口。

启动：uvicorn app.main:app --reload --port 8000
文档：http://localhost:8000/docs （Swagger UI）
"""
from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.api.router import api_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

app = FastAPI(
    title=settings.APP_NAME,
    description="Fund Insight Hub 后端 —— 封装 yingmi-skill MCP，提供基金组合分析、资讯、筛选 API。",
    version="0.1.0",
)

# CORS：允许 Next.js 前端跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BodyLogMiddleware(BaseHTTPMiddleware):
    """记录 422 请求的 body，便于定位校验错误。"""

    async def dispatch(self, request: Request, call_next):
        # 只缓存 POST/PUT/PATCH 的 body
        body_bytes = await request.body()
        response = await call_next(request)
        if response.status_code == 422 and request.url.path.startswith("/api"):
            try:
                body_text = body_bytes.decode("utf-8", errors="replace")[:800]
            except Exception:
                body_text = "<decode failed>"
            logging.getLogger("422debug").warning(
                "422 on %s %s | body=%s",
                request.method,
                request.url.path,
                body_text,
            )
        return response


app.add_middleware(BodyLogMiddleware)


@app.get("/health", tags=["meta"], summary="健康检查")
async def health() -> dict:
    return {"status": "ok", "service": settings.APP_NAME}


@app.get("/", tags=["meta"], summary="根路径")
async def root() -> dict:
    return {
        "service": settings.APP_NAME,
        "docs": "/docs",
        "redoc": "/redoc",
        "endpoints": [
            "/api/portfolio/{diagnose,asset-class,correlation,backtest}",
            "/api/funds/{search,detail,performance,popular}",
            "/api/news/{search,hot-topics}",
            "/api/market/quotations",
            "/api/render/{echart,pdf}",
        ],
    }


app.include_router(api_router, prefix=settings.API_PREFIX)
