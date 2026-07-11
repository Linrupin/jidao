# Fund Insight Hub — 公募基金投资洞察平台

> 全市场 24,550+ 只公募基金的数据分析、组合诊断与 AI 智能报告平台。

## 🚀 快速安装

### 方式 1：在 Claude Code / Codex 中一句话安装

直接对 AI 说：

> **"帮我从 https://github.com/Linrupin/jidao 安装 fund-insight-hub MCP 工具"**

AI 会自动读取仓库中的 `CLAUDE.md` / `AGENTS.md`，执行安装并配置好 MCP。

### 方式 2：终端一键安装

```bash
curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
```

安装完成后重开终端，即可使用：

```bash
fih test           # 测试连接
fih popular        # 热门基金 Top 10
fih search 易方达   # 搜索基金
fih news           # 最新资讯
```

### 方式 3：Claude Code Slash Command

在项目目录下执行 `/install-fund-insight-hub`（需先 clone 本仓库）。

## 项目组成

```
fund-insight-hub/
├── fund-insight-hub-api/     # 后端：FastAPI + MySQL + GLM-5.2 AI
│   ├── app/                  #   FastAPI 应用
│   │   ├── api/              #   API 路由层
│   │   ├── services/         #   业务服务层（基金/资讯/AI报告）
│   │   ├── core/             #   配置、数据库、安全
│   │   └── schemas/          #   Pydantic 模型
│   └── mcp_server/           #   MCP Server（供 Claude Code / Codex 调用）
│
├── fund-insight-hub-app/     # 前端：Next.js 14 + TypeScript + Tailwind
│   ├── app/                  #   App Router 页面
│   ├── components/           #   React 组件
│   └── lib/                  #   API 客户端、状态管理
│
└── docs/                     # 文档
```

## 核心功能

- **基金搜索**：24,550+ 只基金，按代码/名称/类型/风险/收益多维筛选
- **AI 组合诊断**：GLM-5.2 生成专业级投资组合分析（总评、雷达评分、回测、优化建议）
- **财经资讯聚合**：实时财经新闻，来源东方财富/新浪财经
- **用户系统**：JWT 认证，每人独立持仓与历史报告
- **MCP 工具集**：9 个 MCP 工具，供 Claude Code / Codex / Cursor 直接调用
- **基金诊断 Skill**：基于历史收益、夏普比率、最大回撤、波动率与风险偏好的单基金诊断、横向对比和候选池筛选

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 14, TypeScript, Tailwind CSS, ECharts, Zustand |
| 后端 | FastAPI, PyMySQL, aiomysql, PyJWT, bcrypt |
| 数据库 | MySQL 8.0（24,550 只基金 + 1,742 条资讯） |
| AI | 智谱 GLM-5.2（组合分析报告生成） |
| 部署 | Nginx 反向代理, systemd, Ubuntu 24.04 |
| MCP | FastMCP (Python), stdio 传输 |

## 快速开始

### 后端

```bash
cd fund-insight-hub-api
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# 配置 MySQL 连接
export MYSQL_HOST=127.0.0.1
export MYSQL_PORT=3306
export MYSQL_USER=root
export MYSQL_PASSWORD=your_password
export MYSQL_DATABASE=fund_insight_hub

# 启动
uvicorn app.main:app --reload --port 8001
```

### 前端

```bash
cd fund-insight-hub-app
npm install
npm run dev
# 打开 http://localhost:3000
```

### MCP Server

详见 [mcp_server/README.md](./fund-insight-hub-api/mcp_server/README.md)

## 线上部署

- **访问地址**：http://47.100.44.56/fund
- **MCP API**：http://47.100.44.56/fund/api

## License

Private
