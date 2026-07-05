#!/usr/bin/env bash
# ============================================================
# Fund Insight Hub — MCP Server 一键安装脚本
#
# 安装方式：
#   curl -fsSL https://raw.githubusercontent.com/Linrupin/jidao/main/install.sh | bash
#
# 安装完成后，自动配置 Claude Code / Cursor / Codex
# ============================================================
set -euo pipefail

# ─── 颜色输出 ───────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

info()  { echo -e "${BLUE}[INFO]${NC}  $1"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; }

# ─── 横幅 ───────────────────────────────────────────────
echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     Fund Insight Hub — MCP Server 安装程序           ║${NC}"
echo -e "${CYAN}║     公募基金投资洞察 · Claude Code / Codex / Cursor   ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════╝${NC}"
echo ""

# ─── 默认配置 ───────────────────────────────────────────
INSTALL_DIR="${FIH_INSTALL_DIR:-$HOME/.fund-insight-hub}"
REPO_URL="https://github.com/Linrupin/jidao.git"
API_BASE="${FIH_API_BASE:-http://47.100.44.56/fund}"
PYTHON_MIN="3.10"

# ─── 环境检查 ───────────────────────────────────────────
info "检查运行环境..."

# 检查操作系统
OS_TYPE="$(uname -s)"
case "$OS_TYPE" in
    Darwin|Linux) ok "操作系统: $(uname -srm)" ;;
    *) warn "未测试的操作系统: $OS_TYPE，继续安装..." ;;
esac

# 检查 Python
PYTHON_BIN=""
for cmd in python3 python; do
    if command -v "$cmd" &>/dev/null; then
        PY_VERSION="$("$cmd" -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")' 2>/dev/null || echo "0")"
        PY_MAJOR="${PY_VERSION%%.*}"
        PY_MINOR="${PY_VERSION#*.}"
        REQ_MAJOR="${PYTHON_MIN%%.*}"
        REQ_MINOR="${PYTHON_MIN#*.}"
        if [ "$PY_MAJOR" -gt "$REQ_MAJOR" ] 2>/dev/null || { [ "$PY_MAJOR" -eq "$REQ_MAJOR" ] 2>/dev/null && [ "$PY_MINOR" -ge "$REQ_MINOR" ] 2>/dev/null; }; then
            PYTHON_BIN="$cmd"
            ok "Python: $($cmd --version 2>&1)"
            break
        fi
    fi
done

if [ -z "$PYTHON_BIN" ]; then
    error "未找到 Python >= ${PYTHON_MIN}，请先安装："
    echo -e "  macOS:  ${CYAN}brew install python@3.12${NC}"
    echo -e "  Ubuntu: ${CYAN}sudo apt install python3 python3-pip${NC}"
    echo -e "  或访问: ${CYAN}https://www.python.org/downloads/${NC}"
    exit 1
fi

# 检查 git
if ! command -v git &>/dev/null; then
    error "未找到 git，请先安装 git"
    exit 1
fi
ok "Git: $(git --version)"

# 检查 pip
PIP_BIN=""
for cmd in pip3 pip; do
    if command -v "$cmd" &>/dev/null; then
        PIP_BIN="$cmd"
        break
    fi
done
if [ -z "$PIP_BIN" ]; then
    error "未找到 pip，请先安装 pip"
    exit 1
fi
ok "pip: $PIP_BIN"

echo ""

# ─── 安装目录 ───────────────────────────────────────────
if [ -d "$INSTALL_DIR/.git" ]; then
    info "更新已有安装: $INSTALL_DIR"
    cd "$INSTALL_DIR"
    git pull --quiet origin main 2>/dev/null || true
else
    info "克隆仓库到: $INSTALL_DIR"
    mkdir -p "$(dirname "$INSTALL_DIR")"
    git clone --depth 1 "$REPO_URL" "$INSTALL_DIR" 2>/dev/null
    ok "仓库克隆完成"
fi

cd "$INSTALL_DIR"

# ─── 创建虚拟环境 ───────────────────────────────────────
VENV_DIR="$INSTALL_DIR/.venv"
if [ ! -d "$VENV_DIR" ]; then
    info "创建 Python 虚拟环境..."
    "$PYTHON_BIN" -m venv "$VENV_DIR"
    ok "虚拟环境: $VENV_DIR"
fi

# 激活虚拟环境
# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"

# ─── 安装依赖 ───────────────────────────────────────────
info "安装 Python 依赖 (mcp, httpx)..."
pip install --quiet --upgrade pip 2>/dev/null
pip install --quiet "mcp[cli]>=1.28.0" "httpx>=0.27.0" 2>/dev/null
ok "依赖安装完成"

SERVER_PATH="$INSTALL_DIR/fund-insight-hub-api/mcp_server/server.py"
VENV_PYTHON="$VENV_DIR/bin/python"

# 验证 server 文件
if [ ! -f "$SERVER_PATH" ]; then
    error "MCP Server 文件不存在: $SERVER_PATH"
    exit 1
fi

# 验证 server 可导入
info "验证 MCP Server..."
if "$VENV_PYTHON" -c "import sys; sys.path.insert(0, '$INSTALL_DIR/fund-insight-hub-api'); from mcp_server.server import mcp; print('✓ MCP Server 加载成功')" 2>/dev/null; then
    ok "MCP Server 验证通过"
else
    warn "MCP Server 验证失败，但安装会继续"
fi

echo ""

# ─── 创建 fih CLI 入口 ──────────────────────────────────
FIH_BIN="$INSTALL_DIR/bin/fih"
mkdir -p "$(dirname "$FIH_BIN")"

cat > "$FIH_BIN" << 'ENDOFSCRIPT'
#!/usr/bin/env bash
# Fund Insight Hub CLI — 自动生成的入口脚本
export FIH_API_BASE="${FIH_API_BASE:-__API_BASE__}"
SERVER="__SERVER_PATH__"
VENV_PYTHON="__VENV_PYTHON__"

case "${1:-help}" in
    serve|server)
        # 以 stdio 模式启动 MCP Server（供 AI 工具调用）
        exec "$VENV_PYTHON" "$SERVER"
        ;;
    search)
        # 快速搜索基金: fih search <关键词>
        shift
        "$VENV_PYTHON" -c "
import asyncio, sys, json, os
sys.path.insert(0, '__PKG_DIR__')
from mcp_server.server import mcp
async def main():
    kw = ' '.join(sys.argv[1:]) if len(sys.argv) > 1 else ''
    r = await mcp.call_tool('search_funds', {'keyword': kw or '基金', 'size': 5})
    data = json.loads(r[1]['result'])
    total = data.get('total', 0)
    items = data.get('items', [])
    print(f'共 {total} 条结果，显示前 {len(items)} 条:\n')
    for f in items:
        print(f'  {f[\"code\"]}  {f[\"name\"]}')
        r1y = f.get('oneYearReturn')
        if r1y is not None:
            print(f'    净值 {f.get(\"nav\",\"?\")}  |  近1年 {r1y}%')
        else:
            print(f'    净值 {f.get(\"nav\",\"?\")}')
        print()
asyncio.run(main())
" "$@"
        ;;
    popular|hot)
        # 热门基金: fih popular
        "$VENV_PYTHON" -c "
import asyncio, sys, json, os
sys.path.insert(0, '__PKG_DIR__')
from mcp_server.server import mcp
async def main():
    r = await mcp.call_tool('get_popular_funds', {'limit': 10})
    data = json.loads(r[1]['result'])
    items = data.get('items', [])
    print(f'🔥 热门基金 Top {len(items)}:\n')
    for i, f in enumerate(items, 1):
        r1y = f.get('oneYearReturn', 0) or 0
        print(f'  {i:2d}. {f[\"code\"]}  {f[\"name\"]}  近1年 +{r1y:.1f}%')
asyncio.run(main())
"
        ;;
    news)
        # 最新资讯: fih news [关键词]
        shift
        "$VENV_PYTHON" -c "
import asyncio, sys, json, os
sys.path.insert(0, '__PKG_DIR__')
from mcp_server.server import mcp
async def main():
    kw = ' '.join(sys.argv[1:]) if len(sys.argv) > 1 else None
    r = await mcp.call_tool('search_news', {'keyword': kw, 'size': 8})
    data = json.loads(r[1]['result'])
    items = data.get('items', [])
    print(f'📰 最新资讯 {len(items)} 条:\n')
    for n in items:
        print(f'  [{n.get(\"source\",\"\")}] {n[\"title\"]}')
        print()
asyncio.run(main())
" "$@"
        ;;
    test)
        # 测试连接
        echo '🧪 测试 MCP Server...'
        "$VENV_PYTHON" -c "
import asyncio, sys, json, os
os.environ['FIH_API_BASE'] = os.environ.get('FIH_API_BASE', '__API_BASE__')
sys.path.insert(0, '__PKG_DIR__')
from mcp_server.server import mcp
async def main():
    r = await mcp.call_tool('get_popular_funds', {'limit': 1})
    data = json.loads(r[1]['result'])
    if data.get('items'):
        f = data['items'][0]
        print(f'✅ 连接成功！数据源正常')
        print(f'   示例: {f[\"code\"]} {f[\"name\"]} 近1年 +{f.get(\"oneYearReturn\",0):.1f}%')
    else:
        print('⚠️  连接成功但无数据，请检查 API 地址')
asyncio.run(main())
" 2>/dev/null || echo '❌ 连接失败，请检查网络和 API 地址'
        ;;
    path)
        echo "$VENV_PYTHON $SERVER"
        ;;
    dir)
        echo "__INSTALL_DIR__"
        ;;
    uninstall)
        echo "卸载 Fund Insight Hub..."
        rm -rf "__INSTALL_DIR__"
        echo "已删除安装目录"
        echo "请手动从 shell 配置文件中移除 PATH 行"
        ;;
    help|--help|-h|*)
        cat << HELPEOF
Fund Insight Hub CLI — 公募基金投资洞察工具

用法:
  fih serve          以 MCP Server 模式启动（stdio，供 AI 工具调用）
  fih search <关键词>  搜索基金（如: fih search 易方达）
  fih popular        查看热门基金排行 Top 10
  fih news [关键词]   查看最新财经资讯
  fih test           测试 API 连接是否正常
  fih path           输出 MCP Server 启动命令（用于手动配置）
  fih dir            输出安装目录
  fih uninstall      卸载

环境变量:
  FIH_API_BASE       后端 API 地址（默认: __API_BASE__）

MCP 配置:
  Claude Code:  claude mcp add fund-insight-hub --env FIH_API_BASE=__API_BASE__ -- $VENV_PYTHON $SERVER
  Cursor:       编辑 ~/.cursor/mcp.json
  Codex:        编辑 ~/.codex/config.json

更多信息: https://github.com/Linrupin/jidao
HELPEOF
        ;;
esac
ENDOFSCRIPT

# 替换占位符为实际路径
sed -i.bak \
    -e "s|__API_BASE__|$API_BASE|g" \
    -e "s|__SERVER_PATH__|$SERVER_PATH|g" \
    -e "s|__VENV_PYTHON__|$VENV_PYTHON|g" \
    -e "s|__PKG_DIR__|$INSTALL_DIR/fund-insight-hub-api|g" \
    -e "s|__INSTALL_DIR__|$INSTALL_DIR|g" \
    "$FIH_BIN"
rm -f "$FIH_BIN.bak"

chmod +x "$FIH_BIN"
ok "CLI 入口: $FIH_BIN"

echo ""

# ─── 添加到 PATH ────────────────────────────────────────
SHELL_NAME="$(basename "$SHELL")"
PATH_LINE="export PATH=\"$INSTALL_DIR/bin:\$PATH\""

add_to_path() {
    local rc_file="$1"
    if ! grep -qF "$INSTALL_DIR/bin" "$rc_file" 2>/dev/null; then
        echo "" >> "$rc_file"
        echo "# Fund Insight Hub CLI" >> "$rc_file"
        echo "$PATH_LINE" >> "$rc_file"
        ok "已添加 PATH 到 $rc_file"
        return 0
    fi
    return 1
}

PATH_ADDED=false
case "$SHELL_NAME" in
    zsh)
        add_to_path "$HOME/.zshrc" && PATH_ADDED=true
        ;;
    bash)
        for rc in "$HOME/.bashrc" "$HOME/.bash_profile"; do
            add_to_path "$rc" && PATH_ADDED=true && break
        done
        ;;
    fish)
        echo "set -gx PATH $INSTALL_DIR/bin \$PATH" >> "$HOME/.config/fish/config.fish" 2>/dev/null
        ok "已添加 PATH 到 fish config"
        PATH_ADDED=true
        ;;
esac

if [ "$PATH_ADDED" = false ]; then
    warn "未能自动添加 PATH，请手动添加以下行到你的 shell 配置文件:"
    echo -e "  ${CYAN}$PATH_LINE${NC}"
fi

echo ""

# ─── 自动配置 AI 工具 ───────────────────────────────────
info "检测已安装的 AI 编程工具..."

# Claude Code
if command -v claude &>/dev/null; then
    ok "检测到 Claude Code"
    info "配置 Claude Code MCP Server..."
    if claude mcp add fund-insight-hub \
        --env "FIH_API_BASE=$API_BASE" \
        -- "$VENV_PYTHON" "$SERVER_PATH" 2>/dev/null; then
        ok "Claude Code 配置成功！重启 Claude Code 后输入 /mcp 查看"
    else
        warn "Claude Code 配置失败，请手动执行:"
        echo -e "  ${CYAN}claude mcp add fund-insight-hub --env FIH_API_BASE=$API_BASE -- $VENV_PYTHON $SERVER_PATH${NC}"
    fi
else
    info "未检测到 Claude Code（安装后可运行 fih 重新配置）"
fi

# Cursor
CURSOR_MCP="$HOME/.cursor/mcp.json"
if [ -d "$HOME/.cursor" ] || [ -d "/Applications/Cursor.app" ]; then
    ok "检测到 Cursor"
    info "配置 Cursor MCP Server..."
    mkdir -p "$(dirname "$CURSOR_MCP")"
    if [ -f "$CURSOR_MCP" ]; then
        # 合并到已有配置
        "$VENV_PYTHON" -c "
import json, sys
path = '$CURSOR_MCP'
try:
    with open(path) as f: cfg = json.load(f)
except: cfg = {}
if 'mcpServers' not in cfg: cfg['mcpServers'] = {}
cfg['mcpServers']['fund-insight-hub'] = {
    'command': '$VENV_PYTHON',
    'args': ['$SERVER_PATH'],
    'env': {'FIH_API_BASE': '$API_BASE'}
}
with open(path, 'w') as f: json.dump(cfg, f, indent=2)
print('✓ Cursor 配置已更新')
" 2>/dev/null && ok "Cursor 配置成功！" || warn "Cursor 配置失败"
    else
        cat > "$CURSOR_MCP" << JSONEOF
{
  "mcpServers": {
    "fund-insight-hub": {
      "command": "$VENV_PYTHON",
      "args": ["$SERVER_PATH"],
      "env": {
        "FIH_API_BASE": "$API_BASE"
      }
    }
  }
}
JSONEOF
        ok "Cursor 配置成功！重启 Cursor 即可使用"
    fi
fi

# Codex
CODEX_CONFIG="$HOME/.codex/config.json"
if [ -d "$HOME/.codex" ]; then
    ok "检测到 Codex"
    info "配置 Codex MCP Server..."
    mkdir -p "$(dirname "$CODEX_CONFIG")"
    "$VENV_PYTHON" -c "
import json
path = '$CODEX_CONFIG'
try:
    with open(path) as f: cfg = json.load(f)
except: cfg = {}
if 'mcpServers' not in cfg: cfg['mcpServers'] = {}
cfg['mcpServers']['fund-insight-hub'] = {
    'command': '$VENV_PYTHON',
    'args': ['$SERVER_PATH'],
    'env': {'FIH_API_BASE': '$API_BASE'}
}
with open(path, 'w') as f: json.dump(cfg, f, indent=2)
print('✓ Codex 配置已更新')
" 2>/dev/null && ok "Codex 配置成功！" || warn "Codex 配置失败"
fi

# VS Code (Copilot)
VSCODE_MCP=""
for d in "$HOME/.vscode" "$HOME/Library/Application Support/Code/User"; do
    if [ -d "$d" ]; then
        VSCODE_MCP="$d/mcp.json"
        break
    fi
done
if [ -n "$VSCODE_MCP" ] && [ -d "/Applications" ]; then
    ok "检测到 VS Code"
    # 不自动配置 VS Code（需要用户在项目级别配置）
fi

echo ""

# ─── 测试 ───────────────────────────────────────────────
info "测试 API 连接..."
TEST_RESULT="$("$VENV_PYTHON" -c "
import asyncio, sys, json, os
os.environ['FIH_API_BASE'] = '$API_BASE'
sys.path.insert(0, '$INSTALL_DIR/fund-insight-hub-api')
from mcp_server.server import mcp
async def main():
    r = await mcp.call_tool('get_popular_funds', {'limit': 1})
    data = json.loads(r[1]['result'])
    if data.get('items'):
        f = data['items'][0]
        print(f'{f[\"code\"]} {f[\"name\"]}')
asyncio.run(main())
" 2>/dev/null || echo "FAIL")"

if [ "$TEST_RESULT" != "FAIL" ]; then
    ok "API 连接正常（$TEST_RESULT）"
else
    warn "API 连接测试失败，可能需要设置自定义 API 地址"
    echo -e "  重新安装: ${CYAN}FIH_API_BASE=http://your-server/fund curl -fsSL ... | bash${NC}"
fi

echo ""

# ─── 完成提示 ───────────────────────────────────────────
echo -e "${GREEN}╔══════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║              ✅  安装完成！                          ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║                                                      ║${NC}"
echo -e "${GREEN}║  安装目录: $INSTALL_DIR"
echo -e "${GREEN}║  CLI 命令: fih                                       ║${NC}"
echo -e "${GREEN}║                                                      ║${NC}"
if [ "$PATH_ADDED" = true ]; then
    echo -e "${GREEN}║  请执行以下命令激活 PATH（或重开终端）:              ║${NC}"
    echo -e "${GREEN}║                                                      ║${NC}"
    if [ "$SHELL_NAME" = "zsh" ]; then
        echo -e "${GREEN}║    source ~/.zshrc                                    ║${NC}"
    elif [ "$SHELL_NAME" = "fish" ]; then
        echo -e "${GREEN}║    source ~/.config/fish/config.fish                  ║${NC}"
    else
        echo -e "${GREEN}║    source ~/.bashrc                                   ║${NC}"
    fi
    echo -e "${GREEN}║                                                      ║${NC}"
fi
echo -e "${GREEN}║  快速测试:                                           ║${NC}"
echo -e "${GREEN}║    fih test          测试连接                        ║${NC}"
echo -e "${GREEN}║    fih popular       热门基金                        ║${NC}"
echo -e "${GREEN}║    fih search 易方达  搜索基金                       ║${NC}"
echo -e "${GREEN}║                                                      ║${NC}"
echo -e "${GREEN}║  在 Claude Code 中使用:                              ║${NC}"
echo -e "${GREEN}║    直接对话：「帮我搜索易方达的基金」                 ║${NC}"
echo -e "${GREEN}║    或输入 /mcp 查看已连接的 MCP Server               ║${NC}"
echo -e "${GREEN}║                                                      ║${NC}"
echo -e "${GREEN}║  GitHub: https://github.com/Linrupin/jidao           ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════╝${NC}"
echo ""
