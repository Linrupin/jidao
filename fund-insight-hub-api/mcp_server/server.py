"""Fund Insight Hub — MCP Server

将 Fund Insight Hub 的核心能力（基金搜索、资讯、组合分析）封装为 MCP 工具，
供 Claude Code、Codex 等 AI 编程工具直接调用。

工作方式：
  - 通过 HTTP 调用已部署的 Fund Insight Hub 后端 API
  - 后端可以是本地 (http://localhost:8001) 或线上 (http://47.100.44.56/fund)
  - 通过环境变量 FIH_API_BASE 指定后端地址

启动方式（stdio 模式，供 Claude Code / Codex 作为子进程启动）：
  python mcp_server/server.py

工具列表：
  - search_funds              基金搜索（关键词/类型/风险/收益区间/排序）
  - get_fund_detail           查看基金详情（按代码）
  - get_popular_funds         热门基金排行
  - search_news               财经资讯搜索
  - get_market_indices        主要市场指数行情
  - generate_portfolio_report AI 组合分析报告（GLM-5.2）
"""
from __future__ import annotations

import asyncio
import json
import os
import sys
from typing import Any
from urllib.parse import urlencode

import httpx
from mcp.server.fastmcp import FastMCP

# ─── 配置 ──────────────────────────────────────────────
# 后端 API 基地址（不含 /api 后缀），通过环境变量覆盖
DEFAULT_API_BASE = os.environ.get("FIH_API_BASE", "http://localhost:8001")
API_BASE = DEFAULT_API_BASE.rstrip("/")
API_PREFIX = "/api"


# ─── HTTP 请求封装 ─────────────────────────────────────
async def api_get(path: str, params: dict | None = None) -> Any:
    """GET 请求后端 API，返回 data 字段。"""
    url = f"{API_BASE}{API_PREFIX}{path}"
    if params:
        # 过滤 None 值
        clean = {k: v for k, v in params.items() if v is not None}
        qs = urlencode(clean)
        url = f"{url}?{qs}" if qs else url
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        body = resp.json()
    if body.get("code") != 0:
        raise ValueError(body.get("message", "API 返回错误"))
    return body.get("data")


async def api_post(path: str, payload: dict) -> Any:
    """POST 请求后端 API，返回 data 字段。"""
    url = f"{API_BASE}{API_PREFIX}{path}"
    async with httpx.AsyncClient(timeout=300) as client:  # AI 报告需要长超时
        resp = await client.post(url, json=payload, headers={"Content-Type": "application/json"})
        resp.raise_for_status()
        body = resp.json()
    if body.get("code") != 0:
        raise ValueError(body.get("message", "API 返回错误"))
    return body.get("data")


# ─── MCP Server ────────────────────────────────────────
mcp = FastMCP(
    "fund-insight-hub",
    instructions=(
        "Fund Insight Hub — 公募基金投资洞察工具集。\n"
        "可搜索全市场基金、查看财经资讯、分析投资组合。\n"
        "数据来源：天天基金、东方财富、新浪财经（已入库 24,000+ 只基金）。"
    ),
)


# ─── 工具 1：基金搜索 ──────────────────────────────────
@mcp.tool()
async def search_funds(
    keyword: str | None = None,
    fund_type: str | None = None,
    risk: str | None = None,
    ret_min: float | None = None,
    ret_max: float | None = None,
    sort: str = "oneYearReturn",
    order: str = "desc",
    page: int = 1,
    size: int = 20,
) -> str:
    """搜索公募基金。支持按关键词、类型、风险等级、收益区间筛选和排序。

    Args:
        keyword: 搜索关键词（基金代码或名称，如 "001606"、"易方达"）
        fund_type: 基金类型。可选值：stock(股票型)、mix(混合型)、bond(债券型)、index(指数型)、qdii(QDII)、money(货币型)
        risk: 风险等级。可选值：1(低)、2(中低)、3(中)、4(中高)、5(高)。支持逗号分隔多值如 "1,2"
        ret_min: 近1年收益下限（百分比，如 10 表示 10%）
        ret_max: 近1年收益上限（百分比）
        sort: 排序字段。可选：oneYearReturn(近1年收益)、sharpe(夏普比率)、maxDrawdown(最大回撤)、nav(净值)、dailyReturn(日收益)
        order: 排序方向。asc(升序) 或 desc(降序)
        page: 页码（从 1 开始）
        size: 每页条数（最大 100）

    Returns:
        JSON 字符串，包含 total（总数）和 items（基金列表）
    """
    params = {
        "keyword": keyword,
        "type": fund_type,
        "risk": risk,
        "retMin": ret_min,
        "retMax": ret_max,
        "sort": sort,
        "order": order,
        "page": page,
        "size": min(size, 100),
    }
    data = await api_get("/funds/search", params)
    return json.dumps(data, ensure_ascii=False, indent=2)


# ─── 工具 2：基金详情 ──────────────────────────────────
@mcp.tool()
async def get_fund_detail(codes: str) -> str:
    """查看一只或多只基金的详细信息。

    Args:
        codes: 基金代码，多个用逗号分隔（如 "001606" 或 "001606,110011"）

    Returns:
        JSON 字符串，包含基金详情（净值、收益、夏普、最大回撤、规模等）
    """
    code_list = [c.strip() for c in codes.split(",") if c.strip()]
    if not code_list:
        return '{"error": "请提供至少一个基金代码"}'
    # 用搜索接口按代码精确查
    results = []
    for code in code_list:
        data = await api_get("/funds/search", {"keyword": code, "size": 1})
        for item in data.get("items", []):
            if item.get("code") == code:
                results.append(item)
                break
    return json.dumps({"items": results, "count": len(results)}, ensure_ascii=False, indent=2)


# ─── 工具 3：热门基金 ──────────────────────────────────
@mcp.tool()
async def get_popular_funds(limit: int = 10) -> str:
    """获取近1年收益最高的热门基金排行。

    Args:
        limit: 返回条数（默认 10，最大 50）

    Returns:
        JSON 字符串，包含热门基金列表
    """
    data = await api_get("/funds/popular", {"limit": min(limit, 50)})
    return json.dumps(data, ensure_ascii=False, indent=2)


# ─── 工具 4：财经资讯搜索 ──────────────────────────────
@mcp.tool()
async def search_news(
    keyword: str | None = None,
    category: str | None = None,
    page: int = 1,
    size: int = 20,
) -> str:
    """搜索财经新闻资讯。数据来源：东方财富、新浪财经等。

    Args:
        keyword: 搜索关键词（如 "半导体"、"降息"）
        category: 资讯分类（如 "基金"、"A股"、"宏观"）
        page: 页码（从 1 开始）
        size: 每页条数（最大 50）

    Returns:
        JSON 字符串，包含资讯列表（标题、摘要、来源、链接、发布时间）
    """
    params = {
        "keyword": keyword,
        "category": category,
        "page": page,
        "size": min(size, 50),
    }
    data = await api_get("/news/search", params)
    return json.dumps(data, ensure_ascii=False, indent=2)


# ─── 工具 5：市场行情 ──────────────────────────────────
@mcp.tool()
async def get_market_indices() -> str:
    """获取主要市场指数的实时行情（上证指数、深证成指、创业板指、沪深300等）。

    Returns:
        JSON 字符串，包含各指数的最新价、涨跌幅、成交量等
    """
    data = await api_get("/market/quotations")
    return json.dumps(data, ensure_ascii=False, indent=2)


# ─── 工具 6：AI 组合分析报告 ───────────────────────────
@mcp.tool()
async def generate_portfolio_report(holdings_json: str) -> str:
    """生成 AI 投资组合分析报告（由 GLM-5.2 驱动）。

    输入持仓基金列表，返回包含组合总评、雷达评分、回测指标、
    资产分布、相关性矩阵、单基金业绩和优化建议的完整报告。

    ⚠️ 此工具调用通常需要 40-90 秒（GLM-5.2 推理时间）。

    Args:
        holdings_json: 持仓 JSON 字符串，格式为基金对象数组。
            每个对象包含 code(基金代码) 和 amount(投入金额)。
            示例：'[{"code":"001606","amount":50000},{"code":"110011","amount":30000}]'

    Returns:
        JSON 字符串，包含完整的 AI 组合分析报告
    """
    try:
        holdings = json.loads(holdings_json)
    except json.JSONDecodeError as e:
        return f'{{"error": "holdings_json 格式错误: {e}"}}'

    if not isinstance(holdings, list) or len(holdings) == 0:
        return '{"error": "请提供至少一只基金的持仓"}'

    # 校验每条持仓
    for h in holdings:
        if not h.get("code"):
            return '{"error": "每条持仓必须包含 code 字段"}'
        if not h.get("amount"):
            h["amount"] = 10000  # 默认金额

    data = await api_post("/report/generate", {"holdings": holdings})
    return json.dumps(data, ensure_ascii=False, indent=2)


# ─── 入口 ──────────────────────────────────────────────
if __name__ == "__main__":
    # stdio 模式启动（供 Claude Code / Codex 作为子进程调用）
    mcp.run(transport="stdio")
