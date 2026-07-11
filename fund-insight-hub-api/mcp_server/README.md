# Fund Insight Hub — MCP Server

将 **Fund Insight Hub**（公募基金投资洞察平台）的核心能力封装为 [MCP (Model Context Protocol)](https://modelcontextprotocol.io) 工具，供 **Claude Code**、**Codex**、**Cursor** 等 AI 编程工具直接调用。

## 概述

- **9 个工具**：基金搜索、基金详情、热门排行、资讯搜索、市场行情、AI 组合分析、单基金诊断、基金横向对比、风险偏好候选池
- **24,550+ 只基金**数据（来源：天天基金、东方财富）
- **GLM-5.2 驱动**的 AI 组合诊断报告
- **stdio 传输**，兼容所有 MCP 客户端

## 工具列表

| 工具 | 说明 | 示例调用场景 |
|------|------|-------------|
| `search_funds` | 按关键词/类型/风险/收益搜索基金 | "帮我找近1年收益超过50%的混合型基金" |
| `get_fund_detail` | 查看基金详细信息 | "001606 这只基金怎么样" |
| `get_popular_funds` | 收益排行榜 | "今年表现最好的基金有哪些" |
| `search_news` | 搜索财经资讯 | "最近有什么基金相关新闻" |
| `get_market_indices` | 主要指数行情 | "今天大盘怎么样" |
| `generate_portfolio_report` | AI 组合分析报告 | "分析我的持仓：001606 5万，110011 3万" |
| `diagnose_fund` | 单基金历史多维诊断 | "诊断基金 001606，按中风险分析" |
| `compare_funds` | 2–5 只基金横向对比 | "比较 001606、110011、005827" |
| `find_funds_by_profile` | 按风险偏好筛选候选池 | "中风险、持有 3-5 年，有哪些指数基金候选" |

## 快速开始

### 1. 安装依赖

```bash
cd fund-insight-hub-api
pip install -r mcp_server/requirements.txt
```

### 2. 配置后端地址

MCP Server 通过 HTTP 调用 Fund Insight Hub 后端 API。支持两种方式：

**方式 A：使用线上 API（推荐，无需本地部署）**
```bash
export FIH_API_BASE=http://47.100.44.56/fund
```

**方式 B：使用本地后端**
```bash
# 先启动后端
cd fund-insight-hub-api
uvicorn app.main:app --port 8001
export FIH_API_BASE=http://localhost:8001
```

### 3. 验证安装

```bash
python mcp_server/server.py --help
# 或直接运行测试
python -c "
import asyncio, os, sys
os.environ['FIH_API_BASE'] = 'http://47.100.44.56/fund'
sys.path.insert(0, '.')
from mcp_server.server import mcp
async def t():
    r = await mcp.call_tool('get_popular_funds', {'limit': 3})
    print(r[1]['result'][:200])
asyncio.run(t())
"
```

## 客户端配置

### Claude Code

#### 方式 1：命令行添加（推荐）

```bash
claude mcp add fund-insight-hub \
  --env FIH_API_BASE=http://47.100.44.56/fund \
  -- python3 /path/to/fund-insight-hub-api/mcp_server/server.py
```

#### 方式 2：编辑配置文件

编辑 `~/.claude/claude_desktop_config.json`（或项目目录下的 `.mcp.json`）：

```json
{
  "mcpServers": {
    "fund-insight-hub": {
      "command": "python3",
      "args": ["/absolute/path/to/fund-insight-hub-api/mcp_server/server.py"],
      "env": {
        "FIH_API_BASE": "http://47.100.44.56/fund"
      }
    }
  }
}
```

> ⚠️ 请将 `/absolute/path/to/` 替换为实际路径。

配置后重启 Claude Code，输入 `/mcp` 可查看已连接的 MCP Server。

### Codex (OpenAI)

在 Codex 配置文件（`~/.codex/config.json` 或项目 `.codex/config.json`）中添加：

```json
{
  "mcpServers": {
    "fund-insight-hub": {
      "command": "python3",
      "args": ["/absolute/path/to/fund-insight-hub-api/mcp_server/server.py"],
      "env": {
        "FIH_API_BASE": "http://47.100.44.56/fund"
      }
    }
  }
}
```

### Cursor

编辑 `~/.cursor/mcp.json`（全局）或项目目录 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "fund-insight-hub": {
      "command": "python3",
      "args": ["/absolute/path/to/fund-insight-hub-api/mcp_server/server.py"],
      "env": {
        "FIH_API_BASE": "http://47.100.44.56/fund"
      }
    }
  }
}
```

### VS Code (Copilot)

在 `.vscode/mcp.json` 中：

```json
{
  "servers": {
    "fund-insight-hub": {
      "type": "stdio",
      "command": "python3",
      "args": ["/absolute/path/to/fund-insight-hub-api/mcp_server/server.py"],
      "env": {
        "FIH_API_BASE": "http://47.100.44.56/fund"
      }
    }
  }
}
```

## 使用示例

配置完成后，在 AI 编程工具中直接用自然语言交互：

### 基金搜索

```
> 帮我搜索易方达的混合型基金，按近1年收益排序，只要前5名

AI 将调用 search_funds(keyword="易方达", fund_type="mix", sort="oneYearReturn", size=5)
```

### 基金详情

```
> 001606 这只基金怎么样？给我详细信息

AI 将调用 get_fund_detail(codes="001606")
```

### 热门排行

```
> 今年收益最高的10只基金是哪些？

AI 将调用 get_popular_funds(limit=10)
```

### 财经资讯

```
> 最近有什么和半导体相关的基金新闻？

AI 将调用 search_news(keyword="半导体")
```

### 市场行情

```
> 今天A股大盘表现如何？

AI 将调用 get_market_indices()
```

### AI 组合分析

```
> 分析我的基金组合：
> - 001606 农银工业4.0  投入5万
> - 110011 易方达中小盘 投入3万
> - 005827 易方达蓝筹精选 投入2万

AI 将调用 generate_portfolio_report(
  holdings_json='[{"code":"001606","amount":50000},{"code":"110011","amount":30000},{"code":"005827","amount":20000}]'
)
（等待 40-90 秒，GLM-5.2 生成完整分析报告）
```

### 基金历史诊断与对比

```
> 诊断基金 001606，风险偏好中等

AI 将调用 diagnose_fund(code="001606", investor_risk="mid")
```

```
> 比较 001606、110011、005827，适合中风险投资者吗？

AI 将调用 compare_funds(codes="001606,110011,005827", investor_risk="mid")
```

> 诊断、对比和候选池仅基于历史公开数据整理，不构成投资建议、买卖指令或收益承诺。

## 架构

```
AI 编程工具 (Claude Code / Codex / Cursor)
        │
        │ stdio (JSON-RPC)
        ▼
┌─────────────────────┐
│  MCP Server (Python) │  ← mcp_server/server.py
│  FastMCP + httpx     │
└─────────┬───────────┘
          │ HTTP API
          ▼
┌─────────────────────┐
│  Fund Insight Hub    │  ← FastAPI 后端
│  FastAPI + MySQL     │     (本地 :8001 或线上 47.100.44.56/fund)
│  24,550+ 只基金      │
│  GLM-5.2 AI 分析     │
└─────────────────────┘
```

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `FIH_API_BASE` | `http://localhost:8001` | 后端 API 基地址（不含 `/api`） |

## 技术栈

- **MCP SDK**: `mcp` v1.28+ (FastMCP)
- **HTTP 客户端**: `httpx` (异步)
- **Python**: 3.10+
- **传输方式**: stdio

## 故障排查

### 工具调用返回空结果

1. 检查后端 API 是否可访问：
   ```bash
   curl http://47.100.44.56/fund/api/funds/popular?limit=1
   ```
2. 确认 `FIH_API_BASE` 环境变量已正确设置
3. 查看 MCP Server 日志（stderr 输出）

### Claude Code 中看不到工具

1. 运行 `/mcp` 查看 MCP Server 状态
2. 确认配置文件 JSON 格式正确
3. 使用绝对路径（不要用 `~` 或相对路径）
4. 重启 Claude Code

### AI 组合分析超时

`generate_portfolio_report` 需要 40-90 秒（GLM-5.2 推理），请耐心等待。如果客户端超时，可在客户端配置中增加超时时间。
