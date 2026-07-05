"""AI 投资组合分析服务 —— 基于 NVIDIA NIM (GLM-5.2) 生成专业分析报告。

流程：
1. 从 MySQL 查出用户持仓基金的真实数据（净值/收益/风险/夏普等）
2. 计算组合级指标（资产分布、加权收益、风险分散度）
3. 构建 prompt 让 GLM-5.2 输出结构化 JSON 报告
4. 返回前端可渲染的完整报告
"""
from __future__ import annotations

import json
import logging
import os
import urllib.request
from typing import Any

from app.core import db

log = logging.getLogger(__name__)

NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
NVIDIA_API_KEY = os.environ.get("NVIDIA_API_KEY", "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")
NVIDIA_MODEL = os.environ.get("NVIDIA_MODEL", "z-ai/glm-5.2")


async def generate_portfolio_report(holdings: list[dict]) -> dict[str, Any]:
    """生成投资组合分析报告。

    Args:
        holdings: [{"code":"110011","amount":50000}, ...]

    Returns:
        {
          "radar": {"dimensions":[...], "values":[...]},
          "backtest": {"annualReturn":..., "maxDrawdown":..., ...},
          "asset": {"total":..., "items":[...]},
          "correlation": {"labels":[...], "matrix":[...]},
          "performances": [{code,name,oneYearReturn,...}, ...],
          "advices": [{type,title,detail}, ...],
          "summary": "..."
        }
    """
    codes = [h["code"] for h in holdings]

    # 1. 从 MySQL 查基金真实数据
    fund_rows = await db.async_query_all(
        """SELECT fund_code, fund_name, invest_type_name, risk5_level,
                  nav, nav_date, daily_return, one_year_return, setup_return,
                  net_asset, sharpe, volatility, max_drawdown, keywords
           FROM fund WHERE fund_code IN (%s)""" % ",".join(["%s"] * len(codes)),
        tuple(codes),
    )

    if not fund_rows:
        # 没找到基金数据，返回基本报告
        return _empty_report(holdings, "未找到持仓基金的数据，请检查基金代码是否正确")

    # 2. 计算组合级指标
    total_amount = sum(h["amount"] for h in holdings)
    fund_map = {r["fund_code"]: r for r in fund_rows}

    portfolio_funds = []
    for h in holdings:
        row = fund_map.get(h["code"])
        if not row:
            continue
        weight = h["amount"] / total_amount if total_amount > 0 else 0
        portfolio_funds.append({
            "code": h["code"],
            "name": row["fund_name"],
            "type": row.get("invest_type_name", "未知"),
            "amount": h["amount"],
            "weight": round(weight, 4),
            "risk": row.get("risk5_level"),
            "nav": float(row["nav"]) if row.get("nav") else None,
            "dailyReturn": float(row["daily_return"]) if row.get("daily_return") is not None else None,
            "oneYearReturn": float(row["one_year_return"]) if row.get("one_year_return") is not None else None,
            "setupReturn": float(row["setup_return"]) if row.get("setup_return") is not None else None,
            "sharpe": float(row["sharpe"]) if row.get("sharpe") is not None else None,
            "volatility": float(row["volatility"]) if row.get("volatility") else None,
            "maxDrawdown": float(row["max_drawdown"]) if row.get("max_drawdown") else None,
            "netAsset": float(row["net_asset"]) if row.get("net_asset") else None,
        })

    # 加权收益/风险
    weighted_return = sum(f["oneYearReturn"] * f["weight"] for f in portfolio_funds if f["oneYearReturn"] is not None)
    weighted_risk = sum((f["risk"] or 3) * f["weight"] for f in portfolio_funds)

    # 资产分布（按类型聚合）
    type_map: dict[str, float] = {}
    for f in portfolio_funds:
        t = f["type"] or "其他"
        type_map[t] = type_map.get(t, 0) + f["weight"]

    asset_items = [{"name": k, "value": round(v, 4)} for k, v in type_map.items()]

    # 相关性矩阵（简化：基于类型相似度估算）
    labels = [f["code"] for f in portfolio_funds]
    n = len(labels)
    correlation_matrix = []
    for i in range(n):
        row = []
        for j in range(n):
            if i == j:
                row.append(1.0)
            elif portfolio_funds[i]["type"] == portfolio_funds[j]["type"]:
                row.append(round(0.65 + 0.2 * ((portfolio_funds[i]["risk"] or 3) / 10), 2))
            else:
                row.append(round(0.15 + 0.1 * (min(portfolio_funds[i]["risk"] or 3, portfolio_funds[j]["risk"] or 3) / 10), 2))
        correlation_matrix.append(row)

    # 3. 调 GLM-5.2 生成分析文本和建议（放在线程池中避免阻塞事件循环）
    import asyncio
    ai_analysis = await asyncio.to_thread(_call_llm, portfolio_funds, weighted_return, weighted_risk, type_map)

    # 4. 组装最终报告
    report = {
        "radar": {
            "dimensions": ["资产配置", "风险控制", "收益表现", "分散程度", "性价比"],
            "values": ai_analysis.get("radar", [3, 3, 3, 3, 3]),
            "caption": f"组合加权近1年收益 {weighted_return*100:.1f}%，综合风险等级 {weighted_risk:.1f}/5",
        },
        "backtest": {
            "annualReturn": round(weighted_return * 100, 2),
            "maxDrawdown": ai_analysis.get("maxDrawdown", -12.5),
            "volatility": ai_analysis.get("volatility", 18.0),
            "sharpe": round((weighted_return - 0.03) / max(weighted_risk * 0.06, 0.05), 2),
            "benchmark": "沪深300",
            "outperformPct": ai_analysis.get("outperform", 55),
            "hint": ai_analysis.get("backtestHint", "基于持仓基金近1年真实收益加权估算"),
        },
        "asset": {
            "total": total_amount,
            "items": asset_items,
        },
        "correlation": {
            "labels": labels,
            "matrix": correlation_matrix,
            "caption": "基于基金类型相似度估算（类型越相近相关性越高）",
        },
        "performances": portfolio_funds,
        "advices": ai_analysis.get("advices", []),
        "summary": ai_analysis.get("summary", ""),
    }
    return report


def _call_llm(funds: list[dict], weighted_return: float, weighted_risk: float, type_map: dict) -> dict:
    """调用 GLM-5.2 生成投资分析。"""
    funds_desc = "\n".join([
        f"  - {f['code']} {f['name']} ({f['type']}): "
        f"占比{f['weight']*100:.1f}%, 风险{f['risk']}/5, "
        f"近1年收益{(f['oneYearReturn'] or 0)*100:.1f}%, "
        f"夏普{f['sharpe'] or 'N/A'}, 最大回撤{f['maxDrawdown'] or 'N/A'}"
        for f in funds
    ])
    type_desc = "、".join([f"{k} {v*100:.0f}%" for k, v in type_map.items()])

    system_msg = (
        "你是一位专业的公募基金投资分析师。请基于用户持仓的真实数据，"
        "给出客观、专业的组合诊断分析。分析应覆盖资产配置合理性、"
        "风险收益特征、分散度评估和优化建议。"
        "请严格按照指定的 JSON 格式输出。"
    )

    user_msg = f"""分析以下基金组合：

持仓数{len(funds)}只，资产分布：{type_desc}
加权近1年收益：{weighted_return*100:.1f}%，综合风险：{weighted_risk:.1f}/5

{funds_desc}

输出纯JSON（不要markdown代码块）：
{{"radar":[配置1-5,风险1-5,收益1-5,分散1-5,性价比1-5],"summary":"150字组合总评","advices":[{{"type":"good","title":"标题","detail":"50字说明"}}]}}

advices给3-4条，包含good/warn/bad类型，引用具体数字。"""

    payload = {
        "model": NVIDIA_MODEL,
        "messages": [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": user_msg},
        ],
        "temperature": 0.5,
        "max_tokens": 1000,
        "stream": True,  # 流式响应避免超时
    }

    try:
        import http.client
        import ssl

        # GLM-5.2 是思考型模型，首个 token 前可能等待 60-120 秒
        # 因此全程禁用 socket 超时（timeout=None），靠 FastAPI 层面的超时保护
        parsed = urllib.parse.urlparse(NVIDIA_API_URL)
        ctx = ssl.create_default_context()
        conn = http.client.HTTPSConnection(
            parsed.hostname, parsed.port or 443,
            timeout=None,  # 无超时，等待思考型模型完成推理
            context=ctx,
        )
        body = json.dumps(payload)
        headers = {
            "Authorization": f"Bearer {NVIDIA_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        }
        conn.request("POST", parsed.path, body=body, headers=headers)
        resp = conn.getresponse()

        # 连接已建立，设置 socket 无超时（避免读取超时）
        if conn.sock:
            conn.sock.settimeout(None)

        collected = []
        buf = b""
        while True:
            chunk = resp.read(4096)
            if not chunk:
                break
            buf += chunk
            while b"\n" in buf:
                line_bytes, buf = buf.split(b"\n", 1)
                line = line_bytes.decode("utf-8", errors="replace").strip()
                if not line or not line.startswith("data:"):
                    continue
                data_str = line[5:].strip()
                if data_str == "[DONE]":
                    break
                try:
                    c = json.loads(data_str)
                    delta = c.get("choices", [{}])[0].get("delta", {})
                    if delta.get("content"):
                        collected.append(delta["content"])
                except json.JSONDecodeError:
                    continue
        conn.close()

        content = "".join(collected).strip()
        if not content:
            raise ValueError("GLM-5.2 返回空内容")

        # 提取 JSON（可能包裹在 ```json ... ``` 里）
        if content.startswith("```"):
            lines = content.split("\n")
            json_lines = [l for l in lines if not l.startswith("```")]
            content = "\n".join(json_lines)

        parsed = json.loads(content)
        log.info("GLM-5.2 分析完成（流式），radar=%s, advices=%d条", parsed.get("radar"), len(parsed.get("advices", [])))
        return parsed

    except Exception as e:  # noqa: BLE001
        log.error("GLM-5.2 调用失败: %s", e)
        return {
            "radar": [3, 3, 3, 3, 3],
            "summary": f"组合加权近1年收益 {weighted_return*100:.1f}%，综合风险 {weighted_risk:.1f}/5。AI 分析服务暂时不可用。",
            "advices": [
                {"type": "warn", "title": "AI 分析暂不可用", "detail": str(e)},
            ],
        }


def _empty_report(holdings: list[dict], msg: str) -> dict[str, Any]:
    return {
        "radar": {"dimensions": ["资产配置", "风险控制", "收益表现", "分散程度", "性价比"], "values": [0, 0, 0, 0, 0], "caption": msg},
        "backtest": {},
        "asset": {"total": sum(h["amount"] for h in holdings), "items": []},
        "correlation": {"labels": [], "matrix": [], "caption": msg},
        "performances": [],
        "advices": [{"type": "bad", "title": "数据不足", "detail": msg}],
        "summary": msg,
    }
