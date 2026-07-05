#!/usr/bin/env bash
# 启动 FastAPI 开发服务器
set -e
cd "$(dirname "$0")"

# 优先用虚拟环境，没有则用系统 python
if [ -d "venv" ]; then
    source venv/bin/activate
fi

exec uvicorn app.main:app --reload --host "${HOST:-0.0.0.0}" --port "${PORT:-8000}"
