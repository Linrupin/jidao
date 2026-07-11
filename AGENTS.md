# AGENTS.md — Fund Insight Hub

## 这是什么

**Fund Insight Hub** 是一个公募基金投资洞察 MCP Server。

提供 9 个工具：基金搜索（24,550+只）、基金详情、热门排行、财经资讯、市场行情、AI 组合分析报告（GLM-5.2）、单基金诊断、基金横向对比、风险偏好候选池。

## 基金诊断 Skill

当用户要求“诊断基金”“比较基金”或“按风险偏好找基金”时，读取并遵守 `.trae/skills/fund-diagnosis/SKILL.md`。

- 单基金：调用 `diagnose_fund(code, investor_risk?)`
- 2–5 只基金：调用 `compare_funds(codes, investor_risk?)`
- 风险偏好候选池：调用 `find_funds_by_profile(investor_risk, horizon?, fund_type?, limit?)`

诊断仅基于历史公开数据整理和风险教育，不承诺收益、不提供直接买卖指令。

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
