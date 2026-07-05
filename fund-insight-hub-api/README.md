# Fund Insight Hub API

Fund Insight Hub 的 Python FastAPI 后端，封装 yingmi-skill MCP，为前端提供 REST API。

## 技术栈

- **框架**：FastAPI 0.111
- **ASGI 服务器**：Uvicorn
- **数据校验**：Pydantic v2
- **数据源**：yingmi-skill MCP（通过 subprocess 调用 `yingmi-skill-cli`）

## 目录结构

```
app/
├── main.py                 # FastAPI 入口（CORS / 健康检查 / 路由挂载）
├── core/
│   └── config.py           # 配置（环境变量 / .env）
├── schemas/
│   └── models.py           # Pydantic 请求/响应模型
├── services/
│   └── yingmi.py           # yingmi-skill MCP 调用封装（asyncio subprocess）
└── api/
    ├── router.py           # 路由聚合
    └── routers/
        ├── portfolio.py    # /api/portfolio/* （诊断/资产/相关性/回测）
        ├── funds.py        # /api/funds/* （搜索/详情/业绩/热门）
        ├── content.py      # /api/news/* + /api/market/* （资讯/行情）
        └── render.py       # /api/render/* （echart/pdf）
```

## 快速开始

```bash
# 1. 安装依赖
pip install -r requirements.txt

# 2. 配置（可选，CLI 默认已初始化 apiKey）
cp .env.example .env

# 3. 启动开发服务器（自动重载）
./run.sh
# 或
uvicorn app.main:app --reload --port 8000

# 4. 访问
#   API 文档（Swagger）：http://localhost:8000/docs
#   ReDoc：              http://localhost:8000/redoc
#   健康检查：           http://localhost:8000/health
```

## API 接口一览

| 方法 | 路径 | 说明 | MCP 工具 |
|------|------|------|----------|
| POST | `/api/portfolio/diagnose` | 组合诊断 | DiagnoseFundPortfolio |
| POST | `/api/portfolio/asset-class` | 资产大类分布 | GetFundAssetClassAnalysis |
| POST | `/api/portfolio/correlation` | 基金相关性矩阵 | GetFundsCorrelation |
| POST | `/api/portfolio/backtest` | 历史回测 | GetFundsBackTest |
| POST | `/api/funds/search` | 基金筛选 | SearchFunds |
| POST | `/api/funds/detail` | 批量基金详情 | BatchGetFundsDetail |
| POST | `/api/funds/performance` | 批量基金业绩 | GetBatchFundPerformance |
| GET  | `/api/funds/popular` | 热门基金 | GetPopularFund + BatchGetFundsDetail |
| POST | `/api/news/search` | 资讯搜索 | SearchFinancialNews |
| GET  | `/api/news/hot-topics` | 热点话题 | SearchHotTopic |
| GET  | `/api/market/quotations` | 市场行情 | GetLatestQuotations |
| POST | `/api/render/echart` | ECharts 渲染 | RenderEchart |
| POST | `/api/render/pdf` | HTML 转 PDF | RenderHtmlToPdf |

## 统一响应格式

```json
{
  "code": 0,
  "message": "ok",
  "data": { ... }
}
```

`code = 0` 表示成功；非 0 表示业务错误（此时 `message` 含错误原因）。

## 前端对接

Next.js 前端只需将环境变量 `NEXT_PUBLIC_API_BASE` 指向 `http://localhost:8000/api`，
然后把 `fetch('/api/...')` 改为 `fetch('http://localhost:8000/api/...')` 即可。

## ⚠️ yingmi-skill 入参字段名陷阱（实测各不相同）

| MCP 工具 | 入参字段 |
|----------|---------|
| `DiagnoseFundPortfolio` | `fundList` |
| `GetFundAssetClassAnalysis` | `holdingList` |
| `GetFundsCorrelation` | `fundCodes` |
| `GetBatchFundPerformance` | `fundCodes`（每次最多 20 只） |
| `RenderEchart` | `option` 必须字符串化，`width`/`height` 也是字符串 |

## 注意事项

- apiKey 仅在服务端通过 CLI 使用，不会出现在代码或响应中。
- MCP 调用是 CLI 子进程，建议生产环境限流（≤5 并发）。
- `RenderEchart` / `RenderHtmlToPdf` 返回 OSS URL，有时效性。
