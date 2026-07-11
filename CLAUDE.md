# CLAUDE.md — Fund Insight Hub

## 这是什么

**Fund Insight Hub** 是一个公募基金投资洞察 MCP Server，提供 9 个工具：

- `search_funds` — 搜索基金（关键词/类型/风险/收益区间）
- `get_fund_detail` — 基金详情
- `get_popular_funds` — 热门基金排行
- `search_news` — 财经资讯搜索
- `get_market_indices` — 市场指数行情
- `generate_portfolio_report` — AI 组合分析报告（GLM-5.2）
- `diagnose_fund` — 单基金历史多维诊断
- `compare_funds` — 2–5 只基金横向对比
- `find_funds_by_profile` — 按风险偏好筛选候选基金

## 基金诊断规则

当用户说“诊断基金”“比较基金”或“按风险偏好找基金”时，按 `.trae/skills/fund-diagnosis/SKILL.md` 执行。诊断只整理历史公开数据与风险信息，不承诺收益、不输出买卖指令。

## 安装指令

当用户要求"安装 fund-insight-hub"、"安装基金分析工具"或类似请求时，执行以下步骤：

### 步骤 1：运行安装脚本

```bash
curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
```

### 步骤 2：激活 PATH

```bash
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null || true
```

### 步骤 3：验证安装

```bash
~/.fund-insight-hub/bin/fih test
```

如果显示"✅ 连接成功"则安装完成。

### 步骤 4：配置 MCP（如果 install.sh 没有自动配置）

```bash
claude mcp add fund-insight-hub \
  --env FIH_API_BASE=http://47.100.44.56/fund \
  -- ~/.fund-insight-hub/.venv/bin/python ~/.fund-insight-hub/fund-insight-hub-api/mcp_server/server.py
```

### 安装后告知用户

安装完成后，告诉用户：
1. 重启 Claude Code（或运行 `/mcp` 检查连接状态）
2. 可用命令：`fih search 易方达`、`fih popular`、`fih news`
3. 在对话中直接说"帮我搜索基金"即可调用工具

## 自定义 API 地址

如果用户有自己的后端部署，替换 `FIH_API_BASE`：

```bash
FIH_API_BASE=https://your-server.com curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
```
