# Fund Insight Hub

基于 Next.js 14 (App Router) + TypeScript + Tailwind CSS 的基金分析投研终端，数据源为 `yingmi-skill` MCP。

## 技术栈

| 层 | 选型 |
|----|------|
| 框架 | Next.js 14 (App Router) |
| 语言 | TypeScript |
| 样式 | Tailwind CSS |
| 图表 | ECharts (`echarts-for-react`) |
| 表格 | TanStack Table |
| 状态 | Zustand（持仓输入持久化到 localStorage） |
| 数据源 | yingmi-skill MCP（服务端通过 CLI 子进程调用） |

## 快速开始

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 生产构建
```

## 目录结构

```
app/
├── layout.tsx                # 根布局
├── page.tsx                  # 首页（市场滚动 + Hero + 热门基金 + 资讯 + 市场温度）
├── report/page.tsx           # 组合分析报告（持仓/雷达/回测/资产/相关性/单基金/建议）
├── news/page.tsx             # 财经资讯汇总（筛选/卡片/热点榜）
├── funds/page.tsx            # 基金库（筛选/大表/一键加入分析）
└── api/                      # 服务端路由 → yingmi-skill MCP
    ├── funds/{search,detail,performance,popular}
    ├── portfolio/{diagnose,asset-class,correlation,backtest}
    ├── news/{search,hot-topics}
    ├── market/quotations
    └── render/{echart,pdf}
components/
├── shell/    # AppShell, MarketTicker, Sidebar
├── home/     # FundInputHero, CapabilityCards, HotFundTable, NewsPreview, MarketTempChart
├── report/   # HoldingInputTable, RadarScoreCard, BacktestKpi, AssetPie, CorrelationHeatmap, SingleFundTable, AdviceCard
├── news/     # FilterSidebar, NewsCard, HotTopicRanking, NewsClient
├── funds/    # FundFilterBar, FundTable, FundsClient
└── ui/       # RiskBadge, Card, Num 等通用组件
lib/
├── types.ts   # 全局 TS 类型
├── yingmi.ts  # yingmi-skill MCP 调用封装（CLI 子进程）
├── store.ts   # Zustand 持仓 store
└── mock.ts    # Phase 2 假数据（取自原型）
```

## 数据接入（Phase 3）

当前页面使用 `lib/mock.ts` 的假数据（还原自设计原型）。真实数据接入方式：

1. **服务端**：`app/api/*` 路由已封装好 yingmi-skill MCP 调用，CLI 会自动读取 `~/.yingmi-skill-cli/config.json` 中的 apiKey。
2. **前端**：将页面中 `mockXxx` 替换为对 `/api/*` 的 `fetch` 调用，按返回字段适配渲染。

### ⚠️ yingmi-skill 入参字段名陷阱（实测各不相同）

| 接口 | 入参字段 |
|------|---------|
| `DiagnoseFundPortfolio` | `fundList` |
| `GetFundAssetClassAnalysis` | `holdingList` |
| `GetFundsCorrelation` | `fundCodes` |
| `GetBatchFundPerformance` | `fundCodes`（每次最多 20 只） |
| `RenderEchart` | `option` 必须是字符串（`JSON.stringify`），`width`/`height` 也是字符串 |

## 注意事项

- `yingmi-skill` apiKey 仅在服务端使用，所有 MCP 调用必须走 `app/api/` 路由，禁止暴露到前端。
- MCP 调用是 CLI 子进程，建议服务端限流（≤5 并发）。
- `RenderEchart` / `RenderHtmlToPdf` 返回 OSS URL，注意时效性。
- 净值日期显示 `navDate` 字段，不要用 `new Date()`。
