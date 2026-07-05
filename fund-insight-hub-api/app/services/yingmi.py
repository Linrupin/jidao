"""yingmi-skill MCP 调用服务。

通过 subprocess 调用 yingmi-skill-cli，CLI 会自动读取
~/.yingmi-skill-cli/config.json 中的 apiKey，避免密钥泄露到代码中。
"""
from __future__ import annotations

import json
import logging
import shlex
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)


class YingmiError(Exception):
    """yingmi-skill 调用异常。"""

    def __init__(self, tool: str, message: str, raw: str | None = None):
        self.tool = tool
        self.raw = raw
        super().__init__(f"[yingmi:{tool}] {message}")


def _build_command(tool: str, payload: dict[str, Any]) -> list[str]:
    """构造 yingmi-skill-cli mcp call 命令。

    使用参数数组形式传给 subprocess，避免 shell 注入风险。
    payload 通过 stdin 传入更安全；这里 CLI 支持 --input，用 JSON 字符串。
    """
    bin_name = settings.YINGMI_CLI_BIN
    payload_json = json.dumps(payload, ensure_ascii=False)
    return [bin_name, "mcp", "call", tool, "--input", payload_json]


async def call_mcp(tool: str, payload: dict[str, Any]) -> Any:
    """调用 yingmi-skill MCP 工具，返回解析后的 JSON 结果。

    Args:
        tool: MCP 工具名，如 "DiagnoseFundPortfolio"
        payload: 入参字典（注意各工具字段名不同，见下方常量）

    Returns:
        CLI stdout 解析后的 Python 对象

    Raises:
        YingmiError: 调用失败（CLI 不存在 / 超时 / 返回非 JSON / 业务错误）
    """
    import asyncio

    cmd = _build_command(tool, payload)
    logger.info("yingmi call: %s %s", tool, json.dumps(payload, ensure_ascii=False))

    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
    except FileNotFoundError:
        raise YingmiError(
            tool,
            f"未找到 yingmi-skill-cli 可执行文件 '{settings.YINGMI_CLI_BIN}'，"
            "请确认已全局安装并加入 PATH，或在 .env 中设置 YINGMI_CLI_BIN。",
        )

    try:
        stdout_bytes, stderr_bytes = await asyncio.wait_for(
            proc.communicate(), timeout=settings.YINGMI_CLI_TIMEOUT
        )
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        raise YingmiError(tool, f"调用超时（{settings.YINGMI_CLI_TIMEOUT}s）")

    stdout = stdout_bytes.decode("utf-8", errors="replace").strip()
    stderr = stderr_bytes.decode("utf-8", errors="replace").strip()

    if proc.returncode != 0:
        raise YingmiError(
            tool,
            f"CLI 退出码 {proc.returncode}：{stderr or stdout[:500]}",
            raw=stderr,
        )

    # CLI 可能返回带日志的混合输出，尝试提取最后一行 JSON
    try:
        return json.loads(stdout)
    except json.JSONDecodeError:
        # 尝试找到第一个 { 到最后一个 } 之间的内容
        first = stdout.find("{")
        last = stdout.rfind("}")
        if first != -1 and last != -1 and last > first:
            try:
                return json.loads(stdout[first : last + 1])
            except json.JSONDecodeError:
                pass
        raise YingmiError(tool, "CLI 返回非 JSON 内容", raw=stdout[:1000])


async def safe_call_mcp(
    tool: str, payload: dict[str, Any], fallback: Any
) -> Any:
    """安全调用：失败时返回 fallback，不抛异常。用于聚合多个接口的场景。"""
    try:
        return await call_mcp(tool, payload)
    except YingmiError as e:
        logger.warning("yingmi %s 调用失败，使用 fallback：%s", tool, e)
        return fallback


# ─── MCP 工具入参字段名速查（实测各不相同，务必对照） ───────────────────
# DiagnoseFundPortfolio       → fundList
# GetFundAssetClassAnalysis   → holdingList
# GetFundsCorrelation         → fundCodes
# GetBatchFundPerformance     → fundCodes（每次最多 20 只）
# BatchGetFundsDetail         → fundCodes
# SearchFunds                 → keyword / sortField / sortOrder / page / size
# GetPopularFund              → （无入参）
# SearchFinancialNews         → keyword / startTime / endTime / page / size
# SearchHotTopic              → size
# GetLatestQuotations         → （无入参）
# RenderEchart                → option(字符串) / width(字符串) / height(字符串)
# RenderHtmlToPdf             → html / format / printBackground
