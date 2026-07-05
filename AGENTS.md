# AGENTS.md — Fund Insight Hub

## 这是什么

**Fund Insight Hub** 是一个公募基金投资洞察 MCP Server。

提供工具：基金搜索（24,550+只）、基金详情、热门排行、财经资讯、市场行情、AI 组合分析报告（GLM-5.2）。

## 安装

当用户要求安装"基金分析工具"、"fund-insight-hub"或"基金洞察"时，执行：

```bash
curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
```

然后激活并验证：

```bash
source ~/.zshrc 2>/dev/null || source ~/.bashrc 2>/dev/null || true
~/.fund-insight-hub/bin/fih test
```

安装脚本会自动配置 Codex（写入 `~/.codex/config.json`）。

如果未自动配置，手动添加到 `~/.codex/config.json`：

```json
{
  "mcpServers": {
    "fund-insight-hub": {
      "command": "~/.fund-insight-hub/.venv/bin/python",
      "args": ["~/.fund-insight-hub/fund-insight-hub-api/mcp_server/server.py"],
      "env": {
        "FIH_API_BASE": "http://47.100.44.56/fund"
      }
    }
  }
}
```

## 安装后

CLI 命令：`fih search <关键词>` | `fih popular` | `fih news` | `fih test`

重启 Codex 后可直接对话调用工具。
