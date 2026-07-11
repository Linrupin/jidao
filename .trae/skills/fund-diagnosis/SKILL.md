---
name: "fund-diagnosis"
description: "Diagnoses public mutual funds with historical return, Sharpe ratio, drawdown, volatility and risk fit. Invoke when users ask to assess, compare, or screen Chinese mutual funds."
---

# Fund Diagnosis

Use Fund Insight Hub MCP tools to organize **historical public fund data** into an explainable diagnosis. This skill supports research and risk education only: it must not promise returns, issue direct buy/sell instructions, or present a historical score as a future forecast.

## When to invoke

Invoke this skill when the user asks to:

- diagnose or evaluate a fund, e.g. “诊断基金 001606”；
- compare two to five funds, e.g. “比较 001606、110011 和 005827”；
- find candidate funds based on risk preference, holding horizon, or fund type;
- understand historical return, Sharpe ratio, maximum drawdown, volatility, or risk-level fit.

Do not use it for real-time trading decisions, guaranteed-return requests, or instructions to execute securities transactions.

## Required MCP tools

Prefer the MCP server tools in this order:

1. `diagnose_fund(code, investor_risk?)` — one-fund historical diagnosis.
2. `compare_funds(codes, investor_risk?)` — compare 2–5 fund codes.
3. `find_funds_by_profile(investor_risk, horizon?, fund_type?, limit?)` — create a risk-filtered candidate pool.
4. `get_fund_detail(codes)` or `search_funds(...)` — retrieve supplementary facts or resolve a name to a code.

## Workflow

### 1. Clarify only what materially changes the analysis

- If the user supplies a code, proceed directly.
- If they supply a name, use `search_funds` first and confirm the code when multiple exact matches exist.
- Ask for risk preference only when the user wants suitability guidance. Allowed values: `low`, `mlow`, `mid`, `mhigh`, `high`.
- A holding horizon is useful for candidate screening but does not replace suitability assessment.

### 2. Select the appropriate tool

| User intent | Tool | Notes |
|---|---|---|
| Single-fund check | `diagnose_fund` | Explain dimensions and risk-fit result. |
| Compare multiple funds | `compare_funds` | Limit input to 2–5 funds. |
| Find a starting candidate pool | `find_funds_by_profile` | Explain screening criteria, then offer diagnosis/comparison. |

### 3. Explain results responsibly

Present these items, where data is available:

1. **Historical data snapshot**: one-year return, Sharpe ratio, maximum drawdown, volatility, risk level, and fund type.
2. **Risk interpretation**: distinguish return from risk-adjusted return; call out large drawdowns or volatility plainly.
3. **Profile fit**: state whether the fund’s published risk level broadly fits the stated risk preference. This is not a recommendation.
4. **Next research step**: for example, inspect fees, manager tenure, holdings concentration, benchmark, investment horizon, and the user’s existing portfolio.

For comparisons, call the `historicalScoreRanking` a **historical indicator summary**, never a “winner” or recommendation.

## Response style

- Use concise, neutral Chinese unless the user asks for another language.
- State missing fields explicitly; never infer or fabricate them.
- If the data service returns `UPSTREAM_TIMEOUT`, `UPSTREAM_NETWORK_ERROR`, or another upstream error, say the data source is temporarily unavailable and invite the user to retry later. Do not make up results.
- Always end with: “以上仅基于历史公开数据整理，不构成投资建议；基金投资有风险。”

## Examples

### Single fund

User: `帮我诊断 001606，风险偏好中等。`

Call: `diagnose_fund(code="001606", investor_risk="mid")`

Then summarize historical metrics, highlight the largest risk signal, explain the broad risk-fit outcome, and include the standard disclaimer.

### Compare funds

User: `比较 001606、110011、005827，适合中风险吗？`

Call: `compare_funds(codes="001606,110011,005827", investor_risk="mid")`

Explain differences in return, Sharpe, drawdown, volatility, and risk levels. Do not tell the user which fund to buy.

### Candidate pool

User: `我中风险，准备持有 3-5 年，找一些指数基金候选。`

Call: `find_funds_by_profile(investor_risk="mid", horizon="3-5年", fund_type="index", limit=10)`

Explain the risk filter and historical-Sharpe ordering. Offer to diagnose shortlisted codes next.
