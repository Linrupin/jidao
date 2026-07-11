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
  - diagnose_fund             单基金多维诊断
  - compare_funds             多基金横向对比
  - find_funds_by_profile     按风险偏好筛选候选基金
"""
from __future__ import annotations

import asyncio
import json
import os
import sys
from statistics import mean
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
    timeout = httpx.Timeout(connect=10.0, read=45.0, write=30.0, pool=10.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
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


# ─── 基金诊断辅助函数 ──────────────────────────────────
def _num(value: Any) -> float | None:
    """安全转换数值，保留数据缺失语义。"""
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _score_range(value: float | None, good: float, bad: float, higher_is_better: bool = True) -> int | None:
    """将连续指标映射到 0-100 分；无数据不强行打分。"""
    if value is None:
        return None
    if higher_is_better:
        if value >= good:
            return 100
        if value <= bad:
            return 0
        return round((value - bad) / (good - bad) * 100)
    if value <= good:
        return 100
    if value >= bad:
        return 0
    return round((bad - value) / (bad - good) * 100)


def _risk_label(level: int | None) -> str:
    return {1: "低风险", 2: "中低风险", 3: "中风险", 4: "中高风险", 5: "高风险"}.get(level, "风险等级待补充")


def _fund_diagnosis(item: dict, investor_risk: str | None = None) -> dict:
    """用真实基金字段生成可解释诊断，不预测未来收益。"""
    one_year = _num(item.get("oneYearReturn"))
    sharpe = _num(item.get("sharpe"))
    drawdown = _num(item.get("maxDrawdown"))
    volatility = _num(item.get("volatility"))
    risk = item.get("risk5Level")
    risk = int(risk) if risk is not None else None

    scores = {
        "收益表现": _score_range(one_year, 30, -15),
        "风险调整后收益": _score_range(sharpe, 1.2, 0),
        "回撤控制": _score_range(abs(drawdown) if drawdown is not None else None, 10, 35, False),
        "波动控制": _score_range(volatility, 12, 35, False),
    }
    usable = [score for score in scores.values() if score is not None]
    overall = round(mean(usable)) if usable else None

    observations: list[dict[str, str]] = []
    if one_year is None:
        observations.append({"level": "info", "title": "收益数据待补充", "detail": "无法据此评估近一年表现，请结合更长周期净值与同类排名判断。"})
    elif one_year >= 30:
        observations.append({"level": "info", "title": "近一年表现较强", "detail": f"近一年收益为 {one_year:.2f}%，但单一周期不代表未来表现。"})
    elif one_year < 0:
        observations.append({"level": "warn", "title": "近一年出现回撤", "detail": f"近一年收益为 {one_year:.2f}%，应结合风险承受能力和持有期限审视。"})
    if sharpe is not None and sharpe < 0.5:
        observations.append({"level": "warn", "title": "风险调整后收益偏弱", "detail": f"夏普比率为 {sharpe:.2f}，需警惕收益未充分覆盖波动风险。"})
    elif sharpe is not None and sharpe >= 1:
        observations.append({"level": "info", "title": "风险调整后收益较好", "detail": f"夏普比率为 {sharpe:.2f}，仅反映历史区间的风险收益效率。"})
    if drawdown is not None and abs(drawdown) >= 25:
        observations.append({"level": "warn", "title": "历史回撤较大", "detail": f"最大回撤为 {drawdown:.2f}%，可能不适合无法承受较大波动的投资者。"})
    if volatility is not None and volatility >= 25:
        observations.append({"level": "warn", "title": "波动水平较高", "detail": f"历史波动率为 {volatility:.2f}%，应避免以短期涨跌作为配置依据。"})

    profile_map = {"low": 1, "mlow": 2, "mid": 3, "mhigh": 4, "high": 5}
    profile_risk = profile_map.get((investor_risk or "").lower())
    suitability = "未提供风险偏好，无法判断适配性"
    if profile_risk and risk:
        gap = risk - profile_risk
        if gap >= 2:
            suitability = "风险等级明显高于所选偏好，建议先确认最大可承受回撤"
            observations.append({"level": "warn", "title": "与风险偏好不完全匹配", "detail": f"基金为{_risk_label(risk)}，高于你的{_risk_label(profile_risk)}偏好。"})
        elif gap <= -2:
            suitability = "风险等级明显低于所选偏好，可作为组合中的稳健部分关注"
        else:
            suitability = "风险等级与所选偏好大致匹配，仍需核对持有期限和现有组合"

    return {
        "fund": item,
        "overallScore": overall,
        "scoreNote": "评分基于可得的近一年收益、夏普比率、最大回撤和波动率进行历史数据归纳，不构成投资建议。",
        "dimensions": scores,
        "riskLabel": _risk_label(risk),
        "suitability": suitability,
        "observations": observations or [{"level": "info", "title": "数据概览", "detail": "当前可得指标未触发显著风险提示，建议结合基金类型、持有期限和组合集中度进一步判断。"}],
        "disclaimer": "本诊断仅基于历史公开数据作信息整理，不预测未来收益、不构成买卖或配置建议。基金投资有风险。",
    }


async def _load_exact_funds(codes: list[str]) -> list[dict]:
    """通过既有公开 API 查询基金，按输入顺序返回精确匹配项。"""
    result: list[dict] = []
    for code in codes:
        data = await api_get("/funds/search", {"keyword": code, "size": 10})
        item = next((row for row in data.get("items", []) if row.get("code") == code), None)
        if item:
            result.append(item)
    return result


def _upstream_error(exc: Exception) -> str:
    """将数据服务故障转换为 MCP 可消费的结构化结果。"""
    if isinstance(exc, httpx.TimeoutException):
        payload = {
            "error": "基金数据服务响应超时，请稍后重试。",
            "code": "UPSTREAM_TIMEOUT",
        }
    elif isinstance(exc, httpx.HTTPStatusError):
        payload = {
            "error": "基金数据服务暂不可用，请稍后重试。",
            "code": "UPSTREAM_HTTP_ERROR",
            "statusCode": exc.response.status_code,
        }
    elif isinstance(exc, httpx.HTTPError):
        payload = {
            "error": "基金数据服务连接失败，请检查服务地址或网络后重试。",
            "code": "UPSTREAM_NETWORK_ERROR",
        }
    else:
        payload = {
            "error": "基金数据服务返回异常，请稍后重试。",
            "code": "UPSTREAM_DATA_ERROR",
        }
    return json.dumps(payload, ensure_ascii=False, indent=2)


# ─── 工具 7：单基金诊断 ────────────────────────────────
@mcp.tool()
async def diagnose_fund(code: str, investor_risk: str | None = None) -> str:
    """对单只公募基金进行多维历史数据体检。

    诊断覆盖收益表现、风险调整后收益（夏普）、历史最大回撤、波动水平与风险偏好适配性。
    输出仅用于信息整理和风险教育，不会给出买卖指令或收益承诺。

    Args:
        code: 6 位基金代码，如 "001606"。
        investor_risk: 可选投资者风险偏好：low、mlow、mid、mhigh、high。
    """
    normalized_code = code.strip()
    if not normalized_code:
        return json.dumps({"error": "请提供基金代码"}, ensure_ascii=False)
    if investor_risk and investor_risk.lower() not in {"low", "mlow", "mid", "mhigh", "high"}:
        return json.dumps({"error": "investor_risk 必须是 low、mlow、mid、mhigh、high 之一"}, ensure_ascii=False)
    try:
        funds = await _load_exact_funds([normalized_code])
    except (httpx.HTTPError, ValueError, json.JSONDecodeError) as exc:
        return _upstream_error(exc)
    if not funds:
        return json.dumps({"error": f"未找到基金代码 {normalized_code} 的数据"}, ensure_ascii=False)
    return json.dumps(_fund_diagnosis(funds[0], investor_risk), ensure_ascii=False, indent=2)


# ─── 工具 8：基金横向对比 ──────────────────────────────
@mcp.tool()
async def compare_funds(codes: str, investor_risk: str | None = None) -> str:
    """横向比较 2-5 只基金的历史风险收益特征。

    Args:
        codes: 基金代码，使用英文逗号分隔，例如 "001606,110011,005827"。
        investor_risk: 可选投资者风险偏好，用于展示风险匹配提示。
    """
    code_list = list(dict.fromkeys(code.strip() for code in codes.split(",") if code.strip()))
    if len(code_list) < 2:
        return json.dumps({"error": "请提供至少 2 只基金代码进行对比"}, ensure_ascii=False)
    if len(code_list) > 5:
        return json.dumps({"error": "单次最多对比 5 只基金"}, ensure_ascii=False)
    if investor_risk and investor_risk.lower() not in {"low", "mlow", "mid", "mhigh", "high"}:
        return json.dumps({"error": "investor_risk 必须是 low、mlow、mid、mhigh、high 之一"}, ensure_ascii=False)
    try:
        funds = await _load_exact_funds(code_list)
    except (httpx.HTTPError, ValueError, json.JSONDecodeError) as exc:
        return _upstream_error(exc)
    missing = [code for code in code_list if code not in {fund.get("code") for fund in funds}]
    diagnoses = [_fund_diagnosis(fund, investor_risk) for fund in funds]
    ranking = sorted(
        [{"code": row["fund"]["code"], "name": row["fund"]["name"], "historicalScore": row["overallScore"]} for row in diagnoses],
        key=lambda row: row["historicalScore"] if row["historicalScore"] is not None else -1,
        reverse=True,
    )
    return json.dumps({
        "comparison": diagnoses,
        "historicalScoreRanking": ranking,
        "missingCodes": missing,
        "comparisonNote": "历史评分用于快速观察指标差异，不代表未来优劣，也不应单独作为选择基金的依据。",
        "disclaimer": "基金投资有风险。请综合基金类型、持有期限、费用、现有组合及自身风险承受能力独立决策。",
    }, ensure_ascii=False, indent=2)


# ─── 工具 9：按风险偏好发现候选基金 ────────────────────
@mcp.tool()
async def find_funds_by_profile(
    investor_risk: str,
    horizon: str = "3-5年",
    fund_type: str | None = None,
    limit: int = 10,
) -> str:
    """依据风险偏好生成基金候选池，并说明筛选逻辑。

    候选池以风险等级和历史风险收益数据筛选，不构成个性化投资建议或收益承诺。

    Args:
        investor_risk: 必填：low、mlow、mid、mhigh、high。
        horizon: 计划持有期限，如 "1年以内"、"1-3年"、"3-5年"、"5年以上"。
        fund_type: 可选基金类型：stock、mix、bond、index、qdii、money。
        limit: 返回数量，1-30。
    """
    risk_map = {
        "low": "1,2",
        "mlow": "2,3",
        "mid": "3",
        "mhigh": "3,4",
        "high": "4,5",
    }
    selected = risk_map.get(investor_risk.lower())
    if not selected:
        return json.dumps({"error": "investor_risk 必须是 low、mlow、mid、mhigh、high 之一"}, ensure_ascii=False)
    try:
        data = await api_get("/funds/search", {
            "risk": selected,
            "type": fund_type,
            "sort": "sharpe",
            "order": "desc",
            "page": 1,
            "size": min(max(limit, 1), 30),
        })
    except (httpx.HTTPError, ValueError, json.JSONDecodeError) as exc:
        return _upstream_error(exc)
    items = data.get("items", [])
    return json.dumps({
        "profile": {"risk": investor_risk, "horizon": horizon, "fundType": fund_type},
        "screeningLogic": f"筛选风险等级 {selected} 的基金，并按历史夏普比率降序展示；持有期限“{horizon}”只作为风险教育提示，不会替代完整适当性评估。",
        "total": data.get("total", 0),
        "items": items,
        "nextStep": "可对候选基金调用 diagnose_fund，或对 2-5 只基金调用 compare_funds 查看历史指标差异。",
        "disclaimer": "候选结果为数据筛选，不构成推荐、买卖建议或未来收益承诺。",
    }, ensure_ascii=False, indent=2)


# ─── 入口 ──────────────────────────────────────────────
if __name__ == "__main__":
    # stdio 模式启动（供 Claude Code / Codex 作为子进程调用）
    mcp.run(transport="stdio")
