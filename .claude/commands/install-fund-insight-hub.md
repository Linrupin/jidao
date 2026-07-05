---
description: 安装 Fund Insight Hub MCP Server — 公募基金投资洞察工具集
allowed-tools: Bash(!~/.fund-insight-hub/bin/fih test 2>/dev/null), Bash(curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash), Bash(source ~/.zshrc 2>/dev/null; source ~/.bashrc 2>/dev/null; ~/.fund-insight-hub/bin/fih test), Bash(claude mcp add fund-insight-hub --env FIH_API_BASE=http://47.100.44.56/fund -- ~/.fund-insight-hub/.venv/bin/python ~/.fund-insight-hub/fund-insight-hub-api/mcp_server/server.py), Bash(~/.fund-insight-hub/bin/fih popular)
---

# 安装 Fund Insight Hub

请按以下步骤安装 Fund Insight Hub MCP Server：

## 1. 运行安装脚本

执行一键安装脚本，它会自动：克隆仓库、创建虚拟环境、安装依赖、配置 CLI 和 MCP。

```bash
curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
```

## 2. 激活 PATH 并验证

```bash
source ~/.zshrc 2>/dev/null; source ~/.bashrc 2>/dev/null; ~/.fund-insight-hub/bin/fih test
```

## 3. 如果 MCP 未自动配置，手动添加

```bash
claude mcp add fund-insight-hub --env FIH_API_BASE=http://47.100.44.56/fund -- ~/.fund-insight-hub/.venv/bin/python ~/.fund-insight-hub/fund-insight-hub-api/mcp_server/server.py
```

## 4. 展示热门基金验证数据可用

```bash
~/.fund-insight-hub/bin/fih popular
```

## 完成后告知用户

安装完成后，向用户报告：
- ✅ 安装状态
- 可用的 6 个 MCP 工具（基金搜索、详情、热门、资讯、行情、AI组合分析）
- CLI 命令：`fih search <关键词>`、`fih popular`、`fih news`
- 重启 Claude Code 后可直接对话调用，如"帮我搜索易方达的基金"
